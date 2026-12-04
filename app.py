from flask import Flask, render_template

app = Flask(__name__)


@app.route('/')
def home():
    return render_template('Home.html')


@app.route('/login')
def login():
    return render_template('index.html')


@app.route('/register')
def register():
    return render_template('register.html')


@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')


@app.route('/products')
def products():
    return render_template('products.html')


# Billing page
# Both URLs will open the same billing page
@app.route('/billing')
@app.route('/billings')
def billings():
    return render_template('billings.html')


if __name__ == '__main__':
    app.run(debug=True)