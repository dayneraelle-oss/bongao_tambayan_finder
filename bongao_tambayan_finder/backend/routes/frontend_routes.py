"""Server-rendered page routes for the owner/customer UI.

Pages (no JWT needed to view; JS sends the token for write actions):
  GET /home               browse + search tambayan spots
  GET /login              login form
  GET /register           register form (choose role: user/owner)
  GET /dashboard          owner panel: create business, upload photo,
                          set location, add products/prices
  GET /business/<id>      spot detail + products + reviews + favorite
"""
import os

from flask import Blueprint, redirect, render_template

frontend_bp = Blueprint("frontend", __name__)


def _spa_index() -> str:
    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    dist_dir = os.path.join(backend_dir, "frontend", "dist")
    if not os.path.isdir(dist_dir):
        dist_dir = os.path.join(os.path.dirname(backend_dir), "frontend", "dist")
    return os.path.join(dist_dir, "index.html")


@frontend_bp.get("/home")
def home():
    return render_template("index.html")


@frontend_bp.get("/login")
def login_page():
    if os.path.isfile(_spa_index()):
        return redirect("/app/auth/login")
    return render_template("login.html")


@frontend_bp.get("/register")
def register_page():
    if os.path.isfile(_spa_index()):
        return redirect("/app/auth/register")
    return render_template("register.html")


@frontend_bp.get("/dashboard")
def dashboard():
    if os.path.isfile(_spa_index()):
        return redirect("/app/owner")
    return render_template("dashboard.html")


@frontend_bp.get("/business/<int:business_id>")
def business_page(business_id: int):
    return render_template("business.html", business_id=business_id)
