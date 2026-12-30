
from database import db
from datetime import datetime, timezone
from sqlalchemy import UniqueConstraint


# =========================================
# USER MODEL
# =========================================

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

    store = db.relationship(
        'Store',
        back_populates='owner',
        uselist=False
    )


# =========================================
# STORE MODEL
# =========================================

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

    owner = db.relationship(
        'User',
        back_populates='store'
    )

    suppliers = db.relationship(
        'Supplier',
        back_populates='store',
        cascade='all, delete-orphan'
    )

    products = db.relationship(
        'Product',
        back_populates='store',
        cascade='all, delete-orphan'
    )


# =========================================
# SUPPLIER MODEL
# =========================================

class Supplier(db.Model):
    __tablename__ = 'suppliers'

    id = db.Column(db.Integer, primary_key=True)

    # Basic supplier information
    supplier_name = db.Column(db.String(100), nullable=False)
    contact_person = db.Column(db.String(100), nullable=False)

    phone = db.Column(db.String(10), nullable=False)
    email = db.Column(db.String(120), nullable=True)
    address = db.Column(db.String(255), nullable=True)

    # Supplier details
    category = db.Column(db.String(50), nullable=False)
    status = db.Column(db.String(20), default='Active', nullable=False)

    # Store relationship
    store_id = db.Column(
        db.Integer,
        db.ForeignKey('stores.id'),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    store = db.relationship(
        'Store',
        back_populates='suppliers'
    )

    products = db.relationship(
        'Product',
        back_populates='supplier'
    )

    def __repr__(self):
        return f'<Supplier {self.supplier_name}>'


# =========================================
# PRODUCT MODEL
# =========================================

class Product(db.Model):
    __tablename__ = 'products'

    id = db.Column(db.Integer, primary_key=True)

    # Basic product information
    product_name = db.Column(db.String(150), nullable=False)
    sku = db.Column(db.String(50), nullable=False)
    brand = db.Column(db.String(100), nullable=True)
    barcode = db.Column(db.String(100), nullable=True)
    category = db.Column(db.String(100), nullable=False)

    # Pricing information
    purchase_price = db.Column(db.Numeric(10, 2), nullable=False)
    selling_price = db.Column(db.Numeric(10, 2), nullable=False)
    mrp = db.Column(db.Numeric(10, 2), nullable=False)
    gst = db.Column(db.Numeric(5, 2), default=0, nullable=False)

    # Inventory information
    stock_quantity = db.Column(db.Integer, default=0, nullable=False)
    unit = db.Column(db.String(30), nullable=False)
    min_stock_level = db.Column(db.Integer, default=5, nullable=False)
    reorder_quantity = db.Column(db.Integer, default=10, nullable=False)

    # Additional information
    expiry_date = db.Column(db.Date, nullable=True)
    status = db.Column(db.String(20), default='Active', nullable=False)

    # Store relationship
    store_id = db.Column(
        db.Integer,
        db.ForeignKey('stores.id'),
        nullable=False
    )

    # Supplier relationship
    supplier_id = db.Column(
        db.Integer,
        db.ForeignKey('suppliers.id'),
        nullable=True
    )

    # Timestamps
    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    updated_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    store = db.relationship(
        'Store',
        back_populates='products'
    )

    supplier = db.relationship(
        'Supplier',
        back_populates='products'
    )

    # Each store must have unique product SKUs
    __table_args__ = (
        UniqueConstraint(
            'store_id',
            'sku',
            name='unique_sku_per_store'
        ),
    )

    def __repr__(self):
        return f'<Product {self.product_name}>'


# =========================================
# SALE MODEL
# =========================================

class Sale(db.Model):
    __tablename__ = 'sales'

    id = db.Column(db.Integer, primary_key=True)

    invoice_number = db.Column(
        db.String(50),
        nullable=False
    )

    # Customer information
    customer_name = db.Column(db.String(100), nullable=True)
    customer_phone = db.Column(db.String(10), nullable=True)

    # Billing calculations
    subtotal = db.Column(db.Numeric(12, 2), nullable=False, default=0)
    discount = db.Column(db.Numeric(12, 2), nullable=False, default=0)
    gst_amount = db.Column(db.Numeric(12, 2), nullable=False, default=0)
    grand_total = db.Column(db.Numeric(12, 2), nullable=False, default=0)

    # Payment information
    payment_method = db.Column(
        db.String(30),
        nullable=False
    )

    payment_status = db.Column(
        db.String(20),
        nullable=False,
        default='Paid'
    )

    # Store relationship
    store_id = db.Column(
        db.Integer,
        db.ForeignKey('stores.id'),
        nullable=False
    )

    # Sale timestamp
    sale_date = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    # Relationships
    store = db.relationship('Store')

    items = db.relationship(
        'SaleItem',
        back_populates='sale',
        cascade='all, delete-orphan'
    )

    __table_args__ = (
        UniqueConstraint(
            'store_id',
            'invoice_number',
            name='unique_invoice_per_store'
        ),
    )

    def __repr__(self):
        return f'<Sale {self.invoice_number}>'


# =========================================
# SALE ITEM MODEL
# =========================================

class SaleItem(db.Model):
    __tablename__ = 'sale_items'

    id = db.Column(db.Integer, primary_key=True)

    # Sale relationship
    sale_id = db.Column(
        db.Integer,
        db.ForeignKey('sales.id'),
        nullable=False
    )

    # Product relationship
    product_id = db.Column(
        db.Integer,
        db.ForeignKey('products.id'),
        nullable=False
    )

    # Product snapshot at the time of sale
    product_name = db.Column(
        db.String(150),
        nullable=False
    )

    sku = db.Column(
        db.String(50),
        nullable=False
    )

    # Quantity and pricing
    quantity = db.Column(db.Integer, nullable=False)

    # Selling price at the time of sale
    unit_price = db.Column(
        db.Numeric(10, 2),
        nullable=False
    )

    # Purchase price at the time of sale
    # Used for historical COGS calculations
    purchase_price_at_sale = db.Column(
        db.Numeric(10, 2),
        nullable=False,
        default=0
    )

    gst_rate = db.Column(
        db.Numeric(5, 2),
        nullable=False,
        default=0
    )

    gst_amount = db.Column(
        db.Numeric(10, 2),
        nullable=False,
        default=0
    )

    line_total = db.Column(
        db.Numeric(12, 2),
        nullable=False
    )

    # Relationships
    sale = db.relationship(
        'Sale',
        back_populates='items'
    )

    product = db.relationship('Product')

    def __repr__(self):
        return f'<SaleItem {self.product_name}>'
