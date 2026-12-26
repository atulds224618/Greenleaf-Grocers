
from database import db
from datetime import datetime, timezone

#User Model
class User(db.Model):

    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)

    full_name = db.Column(db.String(100), nullable=False)

    username = db.Column(db.String(50), unique=True, nullable=False)

    email = db.Column(db.String(120), unique=True, nullable=False)

    phone = db.Column(db.String(10), nullable=False)

    password_hash = db.Column(db.String(255), nullable=False)

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    # Relationship with Store
    store = db.relationship(
        'Store',
        back_populates='owner',
        uselist=False
    )

#Store Model

class Store(db.Model):

    __tablename__ = 'stores'

    id = db.Column(db.Integer, primary_key=True)

    store_name = db.Column(db.String(100), nullable=False)

    store_type = db.Column(db.String(50), nullable=False)

    store_phone = db.Column(db.String(10), nullable=False)

    store_address = db.Column(db.String(255), nullable=False)

    owner_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id'),
        unique=True,
        nullable=False
    )

    # Relationship with User
    owner = db.relationship(
        'User',
        back_populates='store'
    )
