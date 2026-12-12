"""Post / like / comment use-cases (Facebook-style seller feed)."""
from database.connection import db
from models.business import Business
from models.post import Post, PostLike, PostComment
from services.upload_service import save_image, delete_image

MAX_CAPTION = 500


def _is_owner_or_admin(business: Business, user_id: int, is_admin: bool) -> bool:
    return is_admin or business.owner_id == user_id


def create_post(business_id: int, user_id: int, data: dict,
                is_admin: bool = False, image_file=None, base_dir: str = "."):
    b = Business.query.get(business_id)
    if not b:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    if not _is_owner_or_admin(b, user_id, is_admin):
        return {"status": "error", "message": "Only the owner can post here.",
                "data": None}, 403
    caption = str(data.get("caption") or "").strip()
    has_image = bool(getattr(image_file, "filename", ""))
    if not caption and not has_image:
        return {"status": "error", "message": "Write a caption or attach a photo.",
                "data": None}, 400
    if len(caption) > MAX_CAPTION:
        return {"status": "error",
                "message": f"Caption too long (max {MAX_CAPTION}).",
                "data": None}, 400
    post = Post(business_id=business_id, user_id=user_id, caption=caption)
    if has_image:
        try:
            post.image = save_image(image_file, base_dir, "post_images")
        except ValueError as e:
            return {"status": "error", "message": str(e), "data": None}, 400
    db.session.add(post)
    db.session.commit()
    message = ("Post published. Anyone can view it." if b.is_approved else
               "Post saved. It will be public once the listing is approved.")
    return {"status": "success", "message": message,
            "data": post.to_dict()}, 201


def _liked_ids(posts, user_id: int | None) -> set[int]:
    if not user_id or not posts:
        return set()
    ids = [p.id for p in posts]
    return {like.post_id for like in PostLike.query.filter(
        PostLike.user_id == user_id, PostLike.post_id.in_(ids)).all()}


def list_business_posts(business_id: int, user_id: int | None = None):
    b = Business.query.get(business_id)
    if not b:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    if not b.is_approved and user_id != b.owner_id:
        from models.user import User
        u = User.query.get(user_id) if user_id else None
        if not (u and u.role == "admin"):
            return {"status": "error", "message": "Business not found.",
                    "data": None}, 404
    items = (Post.query.filter_by(business_id=business_id)
             .order_by(Post.created_at.desc()).all())
    liked = _liked_ids(items, user_id)
    return {"status": "success", "message": "OK",
            "data": [p.to_dict(liked_by_me=p.id in liked) for p in items]}, 200


def feed(page=1, per_page=10, user_id: int | None = None):
    from utils.helper import paginate_query
    result = paginate_query(
        Post.query.join(Business, Post.business_id == Business.id)
        .filter(Business.is_approved.is_(True))
        .order_by(Post.created_at.desc()), page, per_page)
    liked = _liked_ids(result["items"], user_id)
    result["items"] = [p.to_dict(liked_by_me=p.id in liked)
                       for p in result["items"]]
    return {"status": "success", "message": "OK", "data": result}, 200


def _editable_post(post_id: int, user_id: int, is_admin: bool):
    post = Post.query.get(post_id)
    if not post:
        return None, ({"status": "error", "message": "Post not found.", "data": None}, 404)
    if not is_admin and post.user_id != user_id:
        return None, ({"status": "error", "message": "Forbidden.", "data": None}, 403)
    return post, None


def update_post(post_id: int, user_id: int, data: dict, is_admin: bool = False,
                image_file=None, base_dir: str = "."):
    post, error = _editable_post(post_id, user_id, is_admin)
    if error:
        return error
    caption = str(data.get("caption", post.caption) or "").strip()
    has_upload = bool(getattr(image_file, "filename", ""))
    remove = data.get("remove_image") in (True, "1", "true")
    if not caption and not (has_upload or (post.image and not remove)):
        return {"status": "error", "message": "Write a caption or attach a photo.", "data": None}, 400
    if len(caption) > MAX_CAPTION:
        return {"status": "error", "message": f"Caption too long (max {MAX_CAPTION}).", "data": None}, 400
    old_image = post.image
    if has_upload:
        try:
            post.image = save_image(image_file, base_dir, "post_images")
        except ValueError as e:
            return {"status": "error", "message": str(e), "data": None}, 400
    elif remove:
        post.image = None
    post.caption = caption
    db.session.commit()
    if old_image != post.image:
        delete_image(base_dir, old_image)
    liked = post.id in _liked_ids([post], user_id)
    return {"status": "success", "message": "Post updated.",
            "data": post.to_dict(liked_by_me=liked)}, 200


def delete_post(post_id: int, user_id: int, is_admin: bool = False,
                base_dir: str = "."):
    post, error = _editable_post(post_id, user_id, is_admin)
    if error:
        return error
    old_image = post.image
    db.session.delete(post)
    db.session.commit()
    delete_image(base_dir, old_image)
    return {"status": "success", "message": "Post deleted.",
            "data": None}, 200


def toggle_like(post_id: int, user_id: int):
    post = Post.query.get(post_id)
    if not post:
        return {"status": "error", "message": "Post not found.",
                "data": None}, 404
    existing = PostLike.query.filter_by(post_id=post_id,
                                        user_id=user_id).first()
    if existing:
        db.session.delete(existing)
        liked = False
    else:
        db.session.add(PostLike(post_id=post_id, user_id=user_id))
        liked = True
    db.session.commit()
    post.like_count = PostLike.query.filter_by(post_id=post_id).count()
    db.session.commit()
    return {"status": "success",
            "message": "Liked." if liked else "Unliked.",
            "data": {"liked": liked, "like_count": post.like_count}}, 200


def add_comment(post_id: int, user_id: int, data: dict):
    post = Post.query.get(post_id)
    if not post:
        return {"status": "error", "message": "Post not found.",
                "data": None}, 404
    text = (data.get("text") or "").strip()
    if not text:
        return {"status": "error", "message": "Comment cannot be empty.",
                "data": None}, 400
    if len(text) > MAX_CAPTION:
        return {"status": "error", "message": "Comment too long.",
                "data": None}, 400
    comment = PostComment(post_id=post_id, user_id=user_id, text=text)
    db.session.add(comment)
    db.session.commit()
    post.comment_count = PostComment.query.filter_by(post_id=post_id).count()
    db.session.commit()
    return {"status": "success", "message": "Comment added.",
            "data": comment.to_dict()}, 201


def list_comments(post_id: int):
    if not Post.query.get(post_id):
        return {"status": "error", "message": "Post not found.",
                "data": None}, 404
    items = (PostComment.query.filter_by(post_id=post_id)
             .order_by(PostComment.created_at.asc()).all())
    return {"status": "success", "message": "OK",
            "data": [c.to_dict() for c in items]}, 200


def delete_comment(comment_id: int, user_id: int, is_admin: bool = False):
    comment = PostComment.query.get(comment_id)
    if not comment:
        return {"status": "error", "message": "Comment not found.",
                "data": None}, 404
    if not is_admin and comment.user_id != user_id:
        return {"status": "error", "message": "Forbidden.",
                "data": None}, 403
    post_id = comment.post_id
    db.session.delete(comment)
    db.session.commit()
    post = Post.query.get(post_id)
    if post:
        post.comment_count = PostComment.query.filter_by(
            post_id=post_id).count()
        db.session.commit()
    return {"status": "success", "message": "Comment deleted.",
            "data": None}, 200
