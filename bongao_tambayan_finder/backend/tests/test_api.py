"""API integration tests (stdlib unittest, no extra dependencies).

Run from the project root:
    python -m unittest discover -s tests -v
"""
import base64
import io
import os
import shutil
import tempfile
import unittest

from app import create_app
from database.connection import db
from models.user import User


class ApiTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="tambayan-test-")
        os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(
            cls.tmp, "test.db")
        os.environ["JWT_SECRET_KEY"] = "test-secret"
        os.environ["AUTO_BACKUP"] = "0"
        os.environ["ALLOW_DEV_TOKENS"] = "1"
        os.environ.pop("SMTP_HOST", None)
        os.environ.pop("SMTP_FROM", None)
        cls.app = create_app(base_dir=cls.tmp)
        cls.client = cls.app.test_client()

        with cls.app.app_context():
            db.drop_all()
            db.create_all()
            admin = User(name="Admin", email="admin@test.local", role="admin",
                         email_verified=True)
            admin.set_password("admin123")
            db.session.add(admin)
            db.session.commit()

        admin_login = cls.client.post("/api/auth/login", json={
            "email": "admin@test.local", "password": "admin123"})
        cls.admin_token = admin_login.get_json()["data"]["token"]

        owner = cls.client.post("/api/auth/register", json={
            "name": "Owner One", "email": "owner@test.local",
            "password": "owner123", "role": "owner"})
        owner_data = owner.get_json()["data"]
        cls.client.post("/api/auth/verify-email",
                        json={"token": owner_data["dev_token"]})
        owner_login = cls.client.post("/api/auth/login", json={
            "email": "owner@test.local", "password": "owner123"})
        cls.owner_token = owner_login.get_json()["data"]["token"]

        user = cls.client.post("/api/auth/register", json={
            "name": "Juan User", "email": "user@test.local",
            "password": "user123", "role": "user"})
        user_data = user.get_json()["data"]
        cls.client.post("/api/auth/verify-email",
                        json={"token": user_data["dev_token"]})
        user_login = cls.client.post("/api/auth/login", json={
            "email": "user@test.local", "password": "user123"})
        cls.user_token = user_login.get_json()["data"]["token"]

        cls.near_id = None
        cls.far_id = None
        cls.review_id = None
        cls.post_id = None
        cls.comment_id = None

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def auth(self, token):
        return {"Authorization": f"Bearer {token}"}

    def test_01_health_and_catalogs(self):
        self.assertEqual(self.client.get("/health").status_code, 200)
        body = self.client.get("/api/businesses/categories").get_json()
        self.assertEqual(body["status"], "success")
        self.assertIn("amenities", body["data"])
        amenity_keys = [a["key"] for a in body["data"]["amenities"]]
        self.assertIn("sunset-view", amenity_keys)

    def test_02_duplicate_register_rejected(self):
        resp = self.client.post("/api/auth/register", json={
            "name": "Owner Duplicate", "email": "owner@test.local",
            "password": "owner123"})
        self.assertEqual(resp.status_code, 409)

    def test_02b_unverified_login_blocked(self):
        reg = self.client.post("/api/auth/register", json={
            "name": "Unverified", "email": "unverified@test.local",
            "password": "pass123", "role": "user"})
        self.assertEqual(reg.status_code, 201)
        login = self.client.post("/api/auth/login", json={
            "email": "unverified@test.local", "password": "pass123"})
        self.assertEqual(login.status_code, 403)
        self.assertTrue(login.get_json()["data"]["requires_verification"])

    def test_03_create_businesses_with_amenities(self):
        forbidden = self.client.post("/api/businesses", headers=self.auth(self.user_token),
                                     json={"name": "Nope", "category": "cafe"})
        self.assertEqual(forbidden.status_code, 403)
        near = self.client.post("/api/businesses", headers=self.auth(self.owner_token),
                                json={
                                    "name": "Sunset Deck", "category": "beach",
                                    "barangay": "Poblacion", "price_range": "₱",
                                    "amenities": ["sunset-view", "wifi"],
                                    "latitude": 5.029, "longitude": 119.773,
                                    "description": "Test spot near town.",
                                })
        self.assertEqual(near.status_code, 201, near.get_json())
        self.__class__.near_id = near.get_json()["data"]["id"]
        self.assertEqual(
            set(near.get_json()["data"]["amenities"]),
            {"sunset-view", "wifi"})
        self.assertFalse(near.get_json()["data"]["is_approved"])

        far = self.client.post("/api/businesses", headers=self.auth(self.owner_token),
                               json={
                                   "name": "Far Away Cafe", "category": "cafe",
                                   "barangay": "Simunul", "price_range": "₱₱",
                                   "amenities": ["coffee"],
                                   "latitude": 5.20, "longitude": 119.95,
                               })
        self.assertEqual(far.status_code, 201, far.get_json())
        self.__class__.far_id = far.get_json()["data"]["id"]

        # approve both so public search/feed can see them
        for bid in (self.near_id, self.far_id):
            res = self.client.put(f"/api/admin/businesses/{bid}",
                                  headers=self.auth(self.admin_token),
                                  json={"is_approved": True})
            self.assertEqual(res.status_code, 200, res.get_json())

    def test_04_search_by_amenity(self):
        body = self.client.get(
            "/api/businesses/search?amenities=sunset-view&per_page=50").get_json()
        ids = [b["id"] for b in body["data"]["items"]]
        self.assertIn(self.near_id, ids)
        self.assertNotIn(self.far_id, ids)

    def test_05_nearby_distance_and_radius(self):
        body = self.client.get(
            "/api/businesses/search?lat=5.029&lng=119.773&radius_km=10"
            "&sort_by=distance&per_page=50").get_json()
        items = body["data"]["items"]
        self.assertTrue(items)
        self.assertTrue(all(item["distance_km"] <= 10 for item in items))
        self.assertEqual(items[0]["id"], self.near_id)
        self.assertEqual(
            [i["distance_km"] for i in items],
            sorted(i["distance_km"] for i in items))
        self.assertNotIn(self.far_id, [i["id"] for i in items])

    def test_06_review_updates_rating(self):
        resp = self.client.post(
            f"/api/businesses/{self.near_id}/reviews",
            headers=self.auth(self.user_token),
            json={"rating": 5, "comment": "Great sunset!"})
        self.assertEqual(resp.status_code, 201, resp.get_json())
        self.__class__.review_id = resp.get_json()["data"]["id"]
        detail = self.client.get(
            f"/api/businesses/{self.near_id}").get_json()["data"]
        self.assertGreaterEqual(detail["avg_rating"], 5.0)
        self.assertEqual(detail["total_reviews"], 1)
        self.assertGreaterEqual(detail["view_count"], 1)

    def test_07_favorite_toggle(self):
        path = f"/api/businesses/{self.near_id}/favorite"
        first = self.client.post(path, headers=self.auth(self.user_token))
        self.assertEqual(first.status_code, 201, first.get_json())
        self.assertTrue(first.get_json()["data"]["favorited"])
        favorites = self.client.get(
            "/api/favorites", headers=self.auth(self.user_token)).get_json()
        self.assertIn(self.near_id,
                      [f["business_id"] for f in favorites["data"]])
        second = self.client.post(path, headers=self.auth(self.user_token))
        self.assertFalse(second.get_json()["data"]["favorited"])

    def test_08_post_like_comment(self):
        post = self.client.post(
            f"/api/businesses/{self.near_id}/posts",
            headers=self.auth(self.owner_token),
            json={"caption": "Fresh buko today!"})
        self.assertEqual(post.status_code, 201, post.get_json())
        self.__class__.post_id = post.get_json()["data"]["id"]

        like = self.client.post(
            f"/api/posts/{self.post_id}/like",
            headers=self.auth(self.user_token))
        self.assertEqual(like.status_code, 200, like.get_json())
        self.assertEqual(like.get_json()["data"]["like_count"], 1)

        comment = self.client.post(
            f"/api/posts/{self.post_id}/comments",
            headers=self.auth(self.user_token),
            json={"text": "See you later!"})
        self.assertEqual(comment.status_code, 201, comment.get_json())
        self.__class__.comment_id = comment.get_json()["data"]["id"]

    def test_09_report_and_admin_resolution(self):
        report = self.client.post("/api/reports", headers=self.auth(self.user_token),
                                  json={"target_type": "review",
                                        "target_id": self.review_id,
                                        "reason": "Contains false claims"})
        self.assertEqual(report.status_code, 201, report.get_json())
        report_id = report.get_json()["data"]["id"]

        forbidden = self.client.get("/api/admin/reports",
                                    headers=self.auth(self.user_token))
        self.assertEqual(forbidden.status_code, 403)

        listing = self.client.get("/api/admin/reports?status=open",
                                  headers=self.auth(self.admin_token)).get_json()
        ids = [r["id"] for r in listing["data"]]
        self.assertIn(report_id, ids)

        resolved = self.client.put(
            f"/api/admin/reports/{report_id}",
            headers=self.auth(self.admin_token),
            json={"status": "resolved"})
        self.assertEqual(resolved.status_code, 200, resolved.get_json())

    def test_10_admin_comment_moderation(self):
        listing = self.client.get("/api/admin/comments",
                                  headers=self.auth(self.admin_token)).get_json()
        self.assertIn(self.comment_id, [c["id"] for c in listing["data"]])
        removed = self.client.delete(
            f"/api/admin/comments/{self.comment_id}",
            headers=self.auth(self.admin_token))
        self.assertEqual(removed.status_code, 200, removed.get_json())

    def test_11_admin_stats(self):
        resp = self.client.get("/api/admin/stats",
                               headers=self.auth(self.admin_token))
        self.assertEqual(resp.status_code, 200)
        self.assertIn("total_businesses", resp.get_json()["data"])

    def test_12_invalid_report_rejected(self):
        bad = self.client.post("/api/reports", headers=self.auth(self.user_token),
                               json={"target_type": "nonsense",
                                     "target_id": 1, "reason": "bad"})
        self.assertEqual(bad.status_code, 400)
        missing = self.client.post("/api/reports", headers=self.auth(self.user_token),
                                   json={"target_type": "business",
                                         "target_id": 999999, "reason": "ghost"})
        self.assertEqual(missing.status_code, 404)

    def test_13_owner_image_uploads(self):
        png = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
        auth = self.auth(self.owner_token)
        biz = self.client.post("/api/businesses", headers=auth, data={
            "name": "Upload Cafe", "category": "cafe", "barangay": "Poblacion",
            "price_range": "₱", "image": (io.BytesIO(png), "place.png"),
        }, content_type="multipart/form-data")
        self.assertEqual(biz.status_code, 201, biz.get_json())
        bid = biz.get_json()["data"]["id"]

        prod = self.client.post(
            f"/api/businesses/{bid}/products", headers=auth,
            data={"name": "Menu item", "price": "50", "is_available": "0",
                  "image": (io.BytesIO(png), "food.png")},
            content_type="multipart/form-data")
        self.assertEqual(prod.status_code, 201, prod.get_json())
        self.assertFalse(prod.get_json()["data"]["is_available"])

        post = self.client.post(
            f"/api/businesses/{bid}/posts", headers=auth,
            data={"caption": "Fresh food today",
                  "image": (io.BytesIO(png), "post.png")},
            content_type="multipart/form-data")
        self.assertEqual(post.status_code, 201, post.get_json())

        for rel in (biz.get_json()["data"]["image"],
                    prod.get_json()["data"]["image"],
                    post.get_json()["data"]["image"]):
            served = self.client.get("/" + rel)
            self.assertEqual(served.status_code, 200)
            self.assertEqual(len(served.data), len(png))

    def test_14_email_verification_and_reset(self):
        reg = self.client.post("/api/auth/register", json={
            "name": "Verify User", "email": "verify@test.local",
            "password": "verify123", "role": "user"})
        self.assertEqual(reg.status_code, 201, reg.get_json())
        payload = reg.get_json()["data"]
        self.assertFalse(payload["user"]["email_verified"])
        verify_token = payload.get("dev_token")
        self.assertTrue(verify_token)
        self.assertNotIn("token", payload)

        # cannot login before verification
        blocked = self.client.post("/api/auth/login", json={
            "email": "verify@test.local", "password": "verify123"})
        self.assertEqual(blocked.status_code, 403)

        bad = self.client.post("/api/auth/verify-email", json={"token": "nope"})
        self.assertEqual(bad.status_code, 400)
        ok = self.client.post("/api/auth/verify-email", json={"token": verify_token})
        self.assertEqual(ok.status_code, 200, ok.get_json())
        self.assertTrue(ok.get_json()["data"]["email_verified"])
        again = self.client.post("/api/auth/verify-email", json={"token": verify_token})
        self.assertEqual(again.status_code, 400)

        forgot = self.client.post("/api/auth/forgot-password",
                                  json={"email": "verify@test.local"})
        self.assertEqual(forgot.status_code, 200)
        reset_token = forgot.get_json()["data"].get("dev_token")
        self.assertTrue(reset_token)
        short = self.client.post("/api/auth/reset-password",
                                 json={"token": reset_token, "password": "123"})
        self.assertEqual(short.status_code, 400)
        reset = self.client.post("/api/auth/reset-password",
                                 json={"token": reset_token, "password": "newpass123"})
        self.assertEqual(reset.status_code, 200, reset.get_json())
        self.assertEqual(self.client.post("/api/auth/login", json={
            "email": "verify@test.local", "password": "newpass123"}).status_code, 200)
        self.assertEqual(self.client.post("/api/auth/login", json={
            "email": "verify@test.local", "password": "verify123"}).status_code, 401)
        self.assertEqual(self.client.post("/api/auth/reset-password", json={
            "token": reset_token, "password": "newpass123"}).status_code, 400)

        # resend for an unverified account
        reg2 = self.client.post("/api/auth/register", json={
            "name": "Needs Verify", "email": "needsverify@test.local",
            "password": "verify123", "role": "user"})
        self.assertEqual(reg2.status_code, 201)
        resend = self.client.post("/api/auth/resend-verification",
                                  json={"email": "needsverify@test.local"})
        self.assertEqual(resend.status_code, 200)
        self.assertTrue(resend.get_json()["data"].get("dev_token"))
        unknown = self.client.post("/api/auth/forgot-password",
                                   json={"email": "ghost@test.local"})
        self.assertEqual(unknown.status_code, 200)
        self.assertNotIn("dev_token", unknown.get_json()["data"])

    def test_15_business_photo_gallery(self):
        png = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
        auth = self.auth(self.owner_token)
        biz = self.client.post("/api/businesses", headers=auth, data={
            "name": "Gallery Cafe", "category": "cafe", "barangay": "Poblacion",
        }, content_type="multipart/form-data")
        self.assertEqual(biz.status_code, 201, biz.get_json())
        bid = biz.get_json()["data"]["id"]
        self.assertEqual(biz.get_json()["data"]["photos"], [])

        upload = self.client.post(
            f"/api/businesses/{bid}/photos", headers=auth,
            data={"kind": "spot", "caption": "Dining area",
                  "photos": [(io.BytesIO(png), "spot1.png"),
                             (io.BytesIO(png), "spot2.png")]},
            content_type="multipart/form-data")
        self.assertEqual(upload.status_code, 201, upload.get_json())
        photos = upload.get_json()["data"]["photos"]
        self.assertEqual(len(photos), 2)
        self.assertTrue(all(p["kind"] == "spot" for p in photos))

        # pending business is hidden from public, visible to owner
        public = self.client.get(f"/api/businesses/{bid}")
        self.assertEqual(public.status_code, 404)
        detail = self.client.get(f"/api/businesses/{bid}", headers=auth)
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(len(detail.get_json()["data"]["photos"]), 2)
        self.assertEqual(self.client.get("/" + photos[0]["url"]).status_code, 200)

        bad = self.client.post(
            f"/api/businesses/{bid}/photos", headers=self.auth(self.user_token),
            data={"kind": "menu", "photos": (io.BytesIO(png), "x.png")},
            content_type="multipart/form-data")
        self.assertEqual(bad.status_code, 403)

        removed = self.client.delete(f"/api/businesses/{bid}/photos/0", headers=auth)
        self.assertEqual(removed.status_code, 200, removed.get_json())
        self.assertEqual(len(removed.get_json()["data"]["photos"]), 1)
        self.assertEqual(self.client.get("/" + photos[0]["url"]).status_code, 404)

    def test_16_refresh_token_flow(self):
        login = self.client.post("/api/auth/login", json={
            "email": "user@test.local", "password": "user123"})
        self.assertEqual(login.status_code, 200)
        data = login.get_json()["data"]
        self.assertTrue(data.get("refresh_token"))

        refreshed = self.client.post(
            "/api/auth/refresh",
            headers={"Authorization": f"Bearer {data['refresh_token']}"})
        self.assertEqual(refreshed.status_code, 200, refreshed.get_json())
        self.assertTrue(refreshed.get_json()["data"]["token"])

        wrong = self.client.post(
            "/api/auth/refresh",
            headers={"Authorization": f"Bearer {data['token']}"})
        self.assertEqual(wrong.status_code, 422)


if __name__ == "__main__":
    unittest.main()

