import React, { useEffect, useMemo, useRef, useState } from "react";

// ===== Utilities =====
const currency = (n) => new Intl.NumberFormat(undefined, { style: "currency", currency: "INR" }).format(n);
const uid = () => Math.random().toString(36).slice(2, 9);

// Seed products (extendable)
const SEED = [
  { id: "p1", title: "Echo Dot (5th Gen) Smart Speaker", brand: "Aurelix", category: "Electronics", price: 4499, rating: 4.3, reviews: 12874, stock: 20, img: "https://images.unsplash.com/photo-1585386959984-a41552231658?q=80&w=1200&auto=format&fit=crop" },
  { id: "p2", title: "Noise Cancelling Headphones", brand: "SonicAir", category: "Electronics", price: 8999, rating: 4.5, reviews: 4312, stock: 12, img: "https://images.unsplash.com/photo-1518444082530-7f1fd109e0f4?q=80&w=1200&auto=format&fit=crop" },
  { id: "p3", title: "Stainless Steel Water Bottle 1L", brand: "HydraPro", category: "Home & Kitchen", price: 799, rating: 4.2, reviews: 912, stock: 200, img: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?q=80&w=1200&auto=format&fit=crop" },
  { id: "p4", title: "Ergonomic Office Chair", brand: "ErgoFlex", category: "Furniture", price: 14999, rating: 4.0, reviews: 612, stock: 8, img: "https://images.unsplash.com/photo-1524758631624-e2822e304c36?q=80&w=1200&auto=format&fit=crop" },
  { id: "p5", title: "Android Smartphone 6.5\" 128GB", brand: "NovaOne", category: "Mobiles", price: 18999, rating: 4.4, reviews: 10456, stock: 15, img: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=1200&auto=format&fit=crop" },
  { id: "p6", title: "Running Shoes (Men)", brand: "FleetRun", category: "Fashion", price: 2599, rating: 4.1, reviews: 1890, stock: 60, img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=1200&auto=format&fit=crop" },
  { id: "p7", title: "Laptop 15.6\" i5 16GB/512GB", brand: "Zenix", category: "Computers", price: 52999, rating: 4.6, reviews: 842, stock: 9, img: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=1200&auto=format&fit=crop" },
  { id: "p8", title: "Air Fryer 4L", brand: "AeroCook", category: "Home & Kitchen", price: 7499, rating: 4.3, reviews: 2310, stock: 33, img: "https://images.unsplash.com/photo-1551218370-49e9c1d08713?q=80&w=1200&auto=format&fit=crop" },
  { id: "p9", title: "Smartwatch AMOLED", brand: "PulseX", category: "Wearables", price: 6999, rating: 4.2, reviews: 5043, stock: 27, img: "https://images.unsplash.com/photo-1518441814922-66f62b1e4b56?q=80&w=1200&auto=format&fit=crop" },
  { id: "p10", title: "Backpack 25L", brand: "TrailPack", category: "Fashion", price: 1499, rating: 4.0, reviews: 1120, stock: 100, img: "https://images.unsplash.com/photo-1514477917009-389c76a86b68?q=80&w=1200&auto=format&fit=crop" },
];

function useLocalStorage(key, initial) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }, [key, state]);
  return [state, setState];
}

// ===== App =====
export default function App() {
  const [theme, setTheme] = useLocalStorage("miniAmazonTheme", "system");
  const isDark = useMemo(() => {
    if (theme === "dark") return true;
    if (theme === "light") return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const [products, setProducts] = useLocalStorage("miniAmazonProducts", SEED);
  const [cart, setCart] = useLocalStorage("miniAmazonCart", []); // {id, qty}
  const [wish, setWish] = useLocalStorage("miniAmazonWishlist", []);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("relevance");
  const [priceRange, setPriceRange] = useState([0, 60000]);

  const cats = useMemo(() => ["All", ...Array.from(new Set(products.map(p => p.category)))], [products]);

  // Filters
  const visible = products
    .filter(p => (category === "All" ? true : p.category === category))
    .filter(p => p.price >= priceRange[0] && p.price <= priceRange[1])
    .filter(p => (search ? (p.title + p.brand + p.category).toLowerCase().includes(search.toLowerCase()) : true))
    .sort((a, b) => {
      switch (sort) {
        case "priceLow": return a.price - b.price;
        case "priceHigh": return b.price - a.price;
        case "rating": return b.rating - a.rating;
        case "reviews": return b.reviews - a.reviews;
        default: return 0; // relevance (no-op)
      }
    });

  // Cart helpers
  const addToCart = (id, qty = 1) => setCart(prev => {
    const found = prev.find(i => i.id === id);
    if (found) return prev.map(i => i.id === id ? { ...i, qty: i.qty + qty } : i);
    return [...prev, { id, qty }];
  });
  const setQty = (id, qty) => setCart(prev => prev.map(i => i.id === id ? { ...i, qty: Math.max(1, qty) } : i));
  const removeFromCart = (id) => setCart(prev => prev.filter(i => i.id !== id));
  const cartItems = cart.map(i => ({ ...products.find(p => p.id === i.id), qty: i.qty }));
  const subtotal = cartItems.reduce((s, i) => s + i.qty * i.price, 0);
  const shipping = subtotal > 999 ? 0 : (subtotal ? 99 : 0);
  const tax = Math.round(subtotal * 0.18);
  const total = subtotal + shipping + tax;

  const toggleWish = (id) => setWish(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  // Product modal
  const [active, setActive] = useState(null); // product id
  const activeProduct = products.find(p => p.id === active);

  // Checkout mock
  const [placing, setPlacing] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const nameRef = useRef(null); const addrRef = useRef(null); const pinRef = useRef(null);
  const emailRef = useRef(null); const phoneRef = useRef(null);

  const placeOrder = (e) => {
    e.preventDefault();
    if (!cart.length) return alert("Your cart is empty.");
    const name = nameRef.current.value.trim();
    const addr = addrRef.current.value.trim();
    const pin = pinRef.current.value.trim();
    const email = emailRef.current.value.trim();
    const phone = phoneRef.current.value.trim();
    if (!name || !addr || pin.length < 6 || !/\S+@\S+\.\S+/.test(email) || phone.length < 10) {
      alert("Please fill a valid shipping form.");
      return;
    }
    setPlacing(true);
    setTimeout(() => {
      setOrderId(`#ORD-${Date.now().toString().slice(-6)}-${uid().toUpperCase()}`);
      setCart([]);
      setPlacing(false);
    }, 800);
  };

  return (
    <div className={`min-h-screen ${isDark ? "bg-neutral-950 text-neutral-100" : "bg-neutral-50 text-neutral-900"}`}>
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-neutral-200/60 dark:border-neutral-800/60 bg-white/80 dark:bg-black/40 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center gap-3">
          <a href="#" className="text-xl font-extrabold tracking-tight">mini<span className="text-amber-500">azon</span></a>
          <div className="flex-1" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for products, brands…"
            className="hidden md:block w-[420px] rounded-xl px-4 py-2 text-sm border border-neutral-300 dark:border-neutral-700 bg-transparent"
          />
          <select value={theme} onChange={(e)=>setTheme(e.target.value)} className="rounded-xl px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700 bg-transparent">
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <CartButton count={cart.reduce((s,i)=>s+i.qty,0)} onClick={()=>document.getElementById('cart-panel').showModal()} />
        </div>
        <div className="mx-auto max-w-7xl px-4 pb-3 md:hidden">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for products, brands…"
            className="w-full rounded-xl px-4 py-2 text-sm border border-neutral-300 dark:border-neutral-700 bg-transparent"
          />
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 md:grid-cols-[260px,1fr] gap-6">
        {/* Sidebar filters */}
        <aside className="space-y-6">
          <section className="rounded-2xl border border-neutral-300 dark:border-neutral-800 p-4">
            <h3 className="font-semibold mb-3">Category</h3>
            <div className="grid grid-cols-2 gap-2">
              {cats.map(c => (
                <button key={c} onClick={()=>setCategory(c)} className={`text-sm rounded-xl px-3 py-2 border ${category===c?"bg-amber-500 text-black border-amber-600":"border-neutral-300 dark:border-neutral-700"}`}>{c}</button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-300 dark:border-neutral-800 p-4">
            <h3 className="font-semibold mb-3">Price</h3>
            <div className="flex items-center gap-2 text-sm">
              <input type="number" className="w-24 rounded-lg px-2 py-1 border border-neutral-300 dark:border-neutral-700 bg-transparent" value={priceRange[0]} onChange={(e)=>setPriceRange([Number(e.target.value||0), priceRange[1]])} />
              <span>to</span>
              <input type="number" className="w-24 rounded-lg px-2 py-1 border border-neutral-300 dark:border-neutral-700 bg-transparent" value={priceRange[1]} onChange={(e)=>setPriceRange([priceRange[0], Number(e.target.value||0)])} />
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-300 dark:border-neutral-800 p-4">
            <h3 className="font-semibold mb-3">Sort by</h3>
            <select value={sort} onChange={(e)=>setSort(e.target.value)} className="w-full rounded-lg px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent">
              <option value="relevance">Relevance</option>
              <option value="priceLow">Price: Low to High</option>
              <option value="priceHigh">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
              <option value="reviews">Most Reviewed</option>
            </select>
          </section>

          <section className="rounded-2xl border border-neutral-300 dark:border-neutral-800 p-4">
            <h3 className="font-semibold mb-3">Wishlist</h3>
            {wish.length === 0 ? (
              <p className="text-sm opacity-75">No items yet. ♥ products to save them.</p>
            ) : (
              <ul className="space-y-2">
                {wish.map(id => {
                  const p = products.find(x=>x.id===id);
                  if (!p) return null;
                  return <li key={id} className="text-sm flex items-center gap-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-amber-500" />
                    <button className="hover:underline text-left" onClick={()=>setActive(p.id)}>{p.title}</button>
                  </li>;
                })}
              </ul>
            )}
          </section>
        </aside>

        {/* Products grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl md:text-2xl font-bold">Products</h2>
            <span className="text-sm opacity-70">{visible.length} items</span>
          </div>

          {visible.length === 0 ? (
            <EmptyState onClear={()=>{setCategory("All");setSearch("");setPriceRange([0,60000]);setSort("relevance");}} />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {visible.map(p => (
                <article key={p.id} className="rounded-2xl border border-neutral-300 dark:border-neutral-800 bg-white/70 dark:bg-black/30 overflow-hidden flex flex-col">
                  <button onClick={()=>setActive(p.id)} className="aspect-[4/3] w-full bg-neutral-100 dark:bg-neutral-900">
                    <img src={p.img} alt={p.title} className="w-full h-full object-cover" />
                  </button>
                  <div className="p-3 flex-1 flex flex-col">
                    <h3 className="font-medium line-clamp-2">{p.title}</h3>
                    <p className="text-xs opacity-70 mt-1">by {p.brand}</p>
                    <div className="mt-2 text-sm">⭐ {p.rating} · {p.reviews.toLocaleString()} reviews</div>
                    <div className="mt-2 font-semibold">{currency(p.price)}</div>
                    <div className="mt-2 flex-1" />
                    <div className="flex items-center gap-2">
                      <button onClick={()=>addToCart(p.id,1)} className="flex-1 rounded-xl px-3 py-2 text-sm font-medium bg-amber-500 text-black hover:opacity-90">Add to Cart</button>
                      <button aria-label="wishlist" onClick={()=>toggleWish(p.id)} className={`rounded-xl px-3 py-2 text-sm border ${wish.includes(p.id)?"bg-amber-100 border-amber-400":"border-neutral-300 dark:border-neutral-700"}`}>♥</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Product modal */}
      {activeProduct && (
        <dialog open className="backdrop:bg-black/50 max-w-3xl w-[95%] rounded-2xl border border-neutral-300 dark:border-neutral-800 p-0 bg-white dark:bg-neutral-950">
          <div className="grid md:grid-cols-2">
            <div className="aspect-square bg-neutral-100 dark:bg-neutral-900">
              <img src={activeProduct.img} alt={activeProduct.title} className="w-full h-full object-cover rounded-l-2xl" />
            </div>
            <div className="p-5">
              <h3 className="text-lg md:text-xl font-semibold">{activeProduct.title}</h3>
              <p className="text-sm opacity-80 mt-1">Brand: {activeProduct.brand}</p>
              <div className="mt-2 text-sm">⭐ {activeProduct.rating} · {activeProduct.reviews.toLocaleString()} reviews</div>
              <div className="mt-3 text-2xl font-bold">{currency(activeProduct.price)}</div>
              <p className="mt-2 text-sm opacity-80">In stock: {activeProduct.stock}</p>
              <div className="mt-4 flex items-center gap-2">
                <button onClick={()=>{addToCart(activeProduct.id,1);}} className="rounded-xl px-4 py-2 text-sm font-medium bg-amber-500 text-black hover:opacity-90">Add to Cart</button>
                <button onClick={()=>toggleWish(activeProduct.id)} className="rounded-xl px-4 py-2 text-sm border border-neutral-300 dark:border-neutral-700">{wish.includes(activeProduct.id)?"Remove ♥":"Add ♥"}</button>
                <button onClick={()=>setActive(null)} className="ml-auto rounded-xl px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700">Close</button>
              </div>
            </div>
          </div>
        </dialog>
      )}

      {/* Cart panel */}
      <dialog id="cart-panel" className="backdrop:bg-black/50 max-w-3xl w-[95%] rounded-2xl border border-neutral-300 dark:border-neutral-800 p-0 bg-white dark:bg-neutral-950">
        <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center">
          <h3 className="text-lg font-semibold">Your Cart</h3>
          <button className="ml-auto rounded-xl px-3 py-1.5 text-sm border border-neutral-300 dark:border-neutral-700" onClick={()=>document.getElementById('cart-panel').close()}>Close</button>
        </div>
        <div className="p-5 grid md:grid-cols-[1.2fr,0.8fr] gap-6 max-h-[70vh] overflow-auto">
          <div>
            {cartItems.length===0 ? (
              <p className="opacity-75">Your cart is empty.</p>
            ) : (
              <ul className="space-y-3">
                {cartItems.map(item => (
                  <li key={item.id} className="flex items-start gap-3 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3">
                    <img src={item.img} alt="" className="w-20 h-20 object-cover rounded-lg" />
                    <div className="flex-1">
                      <h4 className="font-medium line-clamp-2">{item.title}</h4>
                      <div className="text-sm mt-1">{currency(item.price)}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <label className="text-sm opacity-75">Qty</label>
                        <input type="number" min={1} value={item.qty} onChange={(e)=>setQty(item.id, Number(e.target.value||1))} className="w-16 rounded-lg px-2 py-1 text-sm border border-neutral-300 dark:border-neutral-700 bg-transparent" />
                        <button onClick={()=>removeFromCart(item.id)} className="ml-auto text-sm rounded-lg px-2 py-1 border border-neutral-300 dark:border-neutral-700">Remove</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="rounded-2xl border border-neutral-300 dark:border-neutral-800 p-4">
              <h4 className="font-semibold mb-3">Order Summary</h4>
              <div className="text-sm space-y-2">
                <Row label="Subtotal" value={currency(subtotal)} />
                <Row label="Shipping" value={shipping===0?"Free":currency(shipping)} />
                <Row label="Tax (GST 18%)" value={currency(tax)} />
                <div className="border-t border-neutral-200 dark:border-neutral-800 pt-2 mt-2" />
                <Row label={<strong>Total</strong>} value={<strong>{currency(total)}</strong>} />
              </div>
              <details className="mt-3">
                <summary className="text-sm cursor-pointer">Have a coupon?</summary>
                <Coupon total={total} />
              </details>
            </div>

            <form onSubmit={placeOrder} className="mt-4 rounded-2xl border border-neutral-300 dark:border-neutral-800 p-4 space-y-3">
              <h4 className="font-semibold">Shipping</h4>
              <input ref={nameRef} placeholder="Full name" className="w-full rounded-lg px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent" />
              <textarea ref={addrRef} placeholder="Address" className="w-full rounded-lg px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent" />
              <div className="grid grid-cols-2 gap-3">
                <input ref={pinRef} placeholder="PIN code" className="rounded-lg px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent" />
                <input ref={phoneRef} placeholder="Phone" className="rounded-lg px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent" />
              </div>
              <input ref={emailRef} placeholder="Email" className="w-full rounded-lg px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent" />
              <button disabled={placing || cartItems.length===0} className="w-full rounded-xl px-4 py-2 text-sm font-medium bg-amber-500 text-black hover:opacity-90 disabled:opacity-50">
                {placing?"Placing Order…":"Place Order"}
              </button>
              {orderId && (
                <p className="text-sm text-green-600">Success! Your order ID is <strong>{orderId}</strong>.</p>
              )}
            </form>
          </div>
        </div>
      </dialog>

      {/* Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 mt-10">
        <div className="mx-auto max-w-7xl px-4 py-10 text-sm opacity-80 grid md:grid-cols-3 gap-4">
          <div>
            <div className="text-lg font-bold">mini<span className="text-amber-500">azon</span></div>
            <p className="mt-2">A demo storefront built with React and Tailwind classes. Not affiliated with Amazon.</p>
          </div>
          <div>
            <h5 className="font-semibold">Help</h5>
            <ul className="mt-2 space-y-1">
              <li><a href="#" className="hover:underline">Customer Service</a></li>
              <li><a href="#" className="hover:underline">Returns & Refunds</a></li>
              <li><a href="#" className="hover:underline">Privacy</a></li>
            </ul>
          </div>
          <div>
            <h5 className="font-semibold">Get the App</h5>
            <p className="mt-2">Install as PWA from your browser menu.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between"><span className="opacity-80">{label}</span><span>{value}</span></div>
  );
}

function Coupon({ total }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState(null);
  return (
    <div className="mt-2 flex items-center gap-2">
      <input value={code} onChange={(e)=>setCode(e.target.value.toUpperCase())} placeholder="Enter code (SAVE10)" className="flex-1 rounded-lg px-3 py-2 border border-neutral-300 dark:border-neutral-700 bg-transparent" />
      <button onClick={()=>{
        if(code==="SAVE10") setMsg(`Applied! You save ${currency(Math.round(total*0.10))} at payment.`);
        else setMsg("Invalid code.");
      }} className="rounded-lg px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700">Apply</button>
      {msg && <span className="text-sm ml-2">{msg}</span>}
    </div>
  );
}

function CartButton({ count, onClick }) {
  return (
    <button onClick={onClick} className="relative rounded-xl px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-700">
      Cart
      {count>0 && <span className="absolute -top-2 -right-2 text-xs bg-amber-500 text-black rounded-full px-1.5 py-0.5">{count}</span>}
    </button>
  );
}

function EmptyState({ onClear }) {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 p-8 text-center">
      <p className="text-lg font-medium">No products match your filters.</p>
      <p className="opacity-75 mt-1">Try clearing search, adjusting price, or choosing another category.</p>
      <button onClick={onClear} className="mt-4 rounded-xl px-4 py-2 text-sm border border-neutral-300 dark:border-neutral-700">Reset Filters</button>
    </div>
  );
}
