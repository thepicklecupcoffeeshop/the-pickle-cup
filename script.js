
// =====================================
// THE PICKLE CUP - FIREBASE COFFEE SHOP
// =====================================

const firebaseConfig = {
  apiKey: "AIzaSyD9eIoLJuH5pLRqRaGkrb4mfOYEBz1dpa0",
  authDomain: "the-pickle-cup.firebaseapp.com",
  databaseURL: "https://the-pickle-cup-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "the-pickle-cup",
  storageBucket: "the-pickle-cup.firebasestorage.app",
  messagingSenderId: "227586937558",
  appId: "1:227586937558:web:04fff4c19a6cf38e45ef77",
  measurementId: "G-ENEHRLKWHP"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

const db = firebase.database();
const auth = firebase.auth();

// =====================================
// COFFEE MENU
// =====================================

const products = [
  {
    name: "Iced Caramel Macchiato",
    price: 120,
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600"
  },
  {
    name: "Iced Spanish Latte",
    price: 110,
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600"
  },
  {
    name: "Iced Americano",
    price: 90,
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600"
  },
  {
    name: "Cappuccino",
    price: 100,
    image: "https://images.unsplash.com/photo-1534778101976-62847782c213?w=600"
  },
  {
    name: "Iced Matcha Latte",
    price: 120,
    image: "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=600"
  },
  {
    name: "Chocolate Mocha",
    price: 115,
    image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=600"
  }
];

let cart = [];
let ordersRef = null;

// Escape customer-provided text before displaying it
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// =====================================
// PAGE NAVIGATION
// =====================================

function showPage(page) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.add("hidden");
  });

  document.getElementById(page).classList.remove("hidden");

  if (page === "cart") displayCart();
  if (page === "admin") {
    updateAdminScreen(auth.currentUser);
  }
}

// =====================================
// DISPLAY PRODUCTS
// =====================================

function displayProducts() {
  const container = document.getElementById("products");

  container.innerHTML = products.map((p, i) => `
    <div class="product">
      <img src="${p.image}" alt="${safeText(p.name)}">
      <h3>${safeText(p.name)}</h3>
      <p>₱${p.price}</p>
      <button onclick="addToCart(${i})">
        ADD TO CART
      </button>
    </div>
  `).join("");
}

// =====================================
// SHOPPING CART
// =====================================

function addToCart(index) {
  const product = products[index];
  const item = cart.find(p => p.name === product.name);

  if (item) {
    item.quantity++;
  } else {
    cart.push({...product, quantity: 1});
  }

  updateCartCount();
  alert("Added to cart!");
}

function updateCartCount() {
  document.getElementById("cartCount").textContent =
    cart.reduce((sum, item) => sum + item.quantity, 0);
}

function displayCart() {
  const container = document.getElementById("cartItems");

  if (!cart.length) {
    container.innerHTML = "<p>Your cart is empty.</p>";
  } else {
    container.innerHTML = cart.map((item, i) => `
      <div class="cart-item">
        <b>${safeText(item.name)}</b>
        <p>₱${item.price} × ${item.quantity}</p>
        <button onclick="changeQuantity(${i}, -1)">−</button>
        <button onclick="changeQuantity(${i}, 1)">+</button>
        <button onclick="removeItem(${i})">Remove</button>
      </div>
    `).join("");
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  document.getElementById("total").textContent =
    "Total: ₱" + total;
}

function changeQuantity(index, amount) {
  cart[index].quantity += amount;

  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }

  updateCartCount();
  displayCart();
}

function removeItem(index) {
  cart.splice(index, 1);
  updateCartCount();
  displayCart();
}

// =====================================
// CUSTOMER PLACE ORDER - FIREBASE
// =====================================

async function placeOrder() {
  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  const address = document.getElementById("customerAddress").value.trim();

  if (!cart.length) {
    alert("Your cart is empty!");
    return;
  }

  if (!name || !phone || !address) {
    alert("Please complete your information.");
    return;
  }

  const button = document.querySelector(
    '#cart button[onclick="placeOrder()"]'
  );

  if (button) button.disabled = true;

  const order = {
    id: Date.now(),
    name: name,
    phone: phone,
    address: address,
    items: cart.map(item => ({
      name: item.name,
      price: item.price,
      quantity: item.quantity
    })),
    total: cart.reduce(
      (sum, item) => sum + item.price * item.quantity, 0
    ),
    status: "Pending",
    date: new Date().toLocaleString()
  };

  try {
    const newOrderRef = db.ref("orders").push();

    await newOrderRef.set(order);

    cart = [];
    updateCartCount();

    document.getElementById("customerName").value = "";
    document.getElementById("customerPhone").value = "";
    document.getElementById("customerAddress").value = "";

    alert("Your order was successfully sent to THE PICKLE CUP!");

    showPage("home");

  } catch (error) {
    console.error("Order error:", error);
    alert("Unable to submit order: " + error.message);
  } finally {
    if (button) button.disabled = false;
  }
}

// =====================================
// ADMIN AUTHENTICATION
// =====================================

async function adminLogin() {
  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;
  const message = document.getElementById("loginMessage");

  if (!email || !password) {
    message.textContent = "Enter your email and password.";
    return;
  }

  message.textContent = "Logging in...";

  try {
    await auth.signInWithEmailAndPassword(email, password);
    message.textContent = "Login successful!";

    showPage("admin");

  } catch (error) {
    console.error(error);
    message.textContent = error.message;
  }
}

async function logout() {
  try {
    await auth.signOut();
    showPage("home");
  } catch (error) {
    alert("Logout failed: " + error.message);
  }
}

// =====================================
// ADMIN LOGIN SCREEN
// =====================================

function updateAdminScreen(user) {
  const login = document.getElementById("adminLogin");
  const dashboard = document.getElementById("adminDashboard");

  if (user) {
    login.classList.add("hidden");
    dashboard.classList.remove("hidden");
    startListeningOrders();
  } else {
    login.classList.remove("hidden");
    dashboard.classList.add("hidden");
    stopListeningOrders();
  }
}

// =====================================
// REAL-TIME FIREBASE ORDERS
// =====================================

function startListeningOrders() {
  if (ordersRef) return;

  ordersRef = db.ref("orders");

  ordersRef.on("value", snapshot => {
    const data = snapshot.val() || {};

    const orderList = Object.entries(data)
      .map(([key, value]) => ({
        ...value,
        firebaseKey: key
      }))
      .sort((a, b) => Number(b.id) - Number(a.id));

    displayOrders(orderList);

  }, error => {
    console.error("Database error:", error);
    document.getElementById("orders").textContent =
      "Unable to load orders: " + error.message;
  });
}

function stopListeningOrders() {
  if (ordersRef) {
    ordersRef.off();
    ordersRef = null;
  }
}

// =====================================
// DISPLAY ADMIN ORDERS
// =====================================

function displayOrders(orderList) {
  const container = document.getElementById("orders");

  if (!orderList.length) {
    container.innerHTML = "<p>No customer orders yet.</p>";
    return;
  }

  container.innerHTML = orderList.map(order => `
    <div class="order-card">
      <h3>Order #${safeText(order.id)}</h3>

      <p><b>Customer:</b> ${safeText(order.name)}</p>
      <p><b>Phone:</b> ${safeText(order.phone)}</p>
      <p><b>Address:</b> ${safeText(order.address)}</p>
      <p><b>Date:</b> ${safeText(order.date)}</p>

      <p><b>Items:</b></p>

      ${(order.items || []).map(item => `
        <p>
          ${safeText(item.name)}
          × ${Number(item.quantity)}
          — ₱${Number(item.price) * Number(item.quantity)}
        </p>
      `).join("")}

      <h3>Total: ₱${Number(order.total)}</h3>

      <p>Status: <b>${safeText(order.status)}</b></p>

      <select onchange="updateStatus('${safeText(order.firebaseKey)}', this.value)">
        <option value="Pending" ${order.status === "Pending" ? "selected" : ""}>Pending</option>
        <option value="Preparing" ${order.status === "Preparing" ? "selected" : ""}>Preparing</option>
        <option value="Ready" ${order.status === "Ready" ? "selected" : ""}>Ready</option>
        <option value="Completed" ${order.status === "Completed" ? "selected" : ""}>Completed</option>
      </select>

      <button onclick="deleteOrder('${safeText(order.firebaseKey)}')">
        DELETE ORDER
      </button>
    </div>
  `).join("");
}

// =====================================
// UPDATE ORDER STATUS
// =====================================

async function updateStatus(key, status) {
  const allowed = ["Pending", "Preparing", "Ready", "Completed"];

  if (!allowed.includes(status)) return;

  try {
    await db.ref("orders/" + key).update({
      status: status
    });

  } catch (error) {
    alert("Unable to update: " + error.message);
  }
}

// =====================================
// DELETE ORDER
// =====================================

async function deleteOrder(key) {
  if (!confirm("Are you sure you want to delete this order?")) {
    return;
  }

  try {
    await db.ref("orders/" + key).remove();

  } catch (error) {
    alert("Unable to delete: " + error.message);
  }
}

// =====================================
// CHECK LOGIN STATUS
// =====================================

auth.onAuthStateChanged(user => {
  updateAdminScreen(user);
});

// =====================================
// START WEBSITE
// =====================================

displayProducts();
updateCartCount();
