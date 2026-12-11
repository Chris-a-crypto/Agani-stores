'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { useCart } from '@/context/CartContext';

export default function CataloguePage() {
  const { cart, addToCart, updateQty, subtotal, totalItems } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [justAddedId, setJustAddedId] = useState(null);
   const [reviews, setReviews] = useState([]);
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
           useEffect(() => {
    loadProducts();
    loadReviews();
  }, []);

  async function loadProducts() {
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setProducts(data.filter((p) => p.is_active !== false));
    }
    setLoading(false);
  }

  async function loadReviews() {
    const { data } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) setReviews(data);
  }
    const categories = useMemo(() => {
    const set = new Set(['All']);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === 'All' || p.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategory, search]);

  function handleAdd(product) {
    addToCart(product);
    setJustAddedId(product.id);
    setTimeout(() => setJustAddedId(null), 650);
  }
    async function handlePostReview(e) {
    e.preventDefault();
    if (!reviewerName.trim() || !comment.trim()) return;
    setSubmittingReview(true);
    setReviewMsg('');

    const { error } = await supabase.from('reviews').insert([
      {
        reviewer_name: reviewerName.trim(),
        rating: Number(rating),
        comment: comment.trim(),
      },
    ]);

    if (error) {
      setReviewMsg(error.message);
    } else {
      setComment('');
      setReviewMsg('Thank you! Your review has been posted.');
      loadReviews();
    }
    setSubmittingReview(false);
  }

  return (
    <div className="space-y-8 pb-24">
            <section className="animate-fade-up rounded-3xl animate-blue-hero text-white p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="max-w-xl space-y-3">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wide">
            ✨ Authentic Skincare & Daily Wellness
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
            Glow with Confidence at Agani Stores
          </h1>
          <p className="text-blue-100 text-sm sm:text-base">
            Fast delivery: <strong>KES 100</strong> within Nairobi & Metro (Rongai, Thika, Juja, Mlolongo, Bypass, Kitengela) and <strong>KES 350</strong> countrywide.
          </p>
              <div className="pt-2 flex flex-wrap gap-3">
            <a
              href="#catalogue"
              className="px-5 py-2.5 rounded-2xl bg-white text-blue-700 font-bold text-sm hover:bg-blue-50 active:bg-sky-200 active:scale-95 transition-all"
            >
              Browse Catalogue
            </a>
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-2xl bg-blue-900/40 border border-white/30 text-white font-semibold text-sm hover:bg-blue-900/60 active:bg-sky-600 active:scale-95 transition-all"
            >
              Login / Register
            </Link>
          </div>
        </div>
      </section>

      <section id="catalogue" className="animate-fade-up space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <h2 className="text-xl font-extrabold text-blue-950">
            Products Catalogue
          </h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full sm:w-72 px-4 py-2.5 rounded-2xl bg-white border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-blue-800 border border-blue-200 hover:bg-blue-100 active:bg-blue-600 active:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
            {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 rounded-3xl bg-white/70 animate-pulse border border-blue-100"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-3xl bg-white p-8 text-center border border-blue-100">
            <p className="text-blue-900 font-semibold">
              No products match your search right now.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredProducts.map((product) => {
              const inCart = cart.find((item) => item.id === product.id);
              const outOfStock = (product.stock ?? 0) <= 0;
              const isAdded = justAddedId === product.id;

              return (
                <div
                  key={product.id}
                  className="animate-fade-up rounded-3xl bg-white border border-blue-100 p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-48 w-full rounded-2xl bg-blue-50 overflow-hidden mb-3 flex items-center justify-center">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-blue-300 font-bold text-sm">
                          Agani Stores
                        </span>
                      )}
                      <span className="absolute top-2.5 right-2.5 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-extrabold shadow">
                        KES {Number(product.price).toLocaleString()}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-blue-950 text-base">
                      {product.name}
                    </h3>
                    {product.description && (
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {product.description}
                      </p>
                    )}
                    <p
                      className={`text-xs font-semibold mt-2 ${
                        outOfStock ? 'text-rose-600' : 'text-sky-600'
                      }`}
                    >
                      {outOfStock
                        ? 'Out of stock'
                        : `In stock: ${product.stock}`}
                    </p>
                  </div>
                  <div className="mt-4">
                    {inCart ? (
                      <div className="flex items-center justify-between gap-2 bg-blue-50 p-1.5 rounded-2xl border border-blue-200">
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, -1)}
                          className="w-9 h-9 rounded-xl btn-blue-outline font-extrabold"
                        >
                          -
                        </button>
                        <span className="font-extrabold text-blue-950 text-sm">
                          {inCart.qty} in cart
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(product.id, 1)}
                          className="w-9 h-9 rounded-xl btn-blue-press font-extrabold"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleAdd(product)}
                        className={`w-full py-3 rounded-2xl font-bold text-sm transition-all active:scale-95 ${
                          outOfStock
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            : isAdded
                            ? 'bg-sky-500 text-white'
                            : 'btn-blue-press'
                        }`}
                      >
                        {outOfStock
                          ? 'Out of Stock'
                          : isAdded
                          ? '✓ Added to Cart'
                          : 'Add to Cart'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      <section className="animate-fade-up rounded-3xl bg-white border border-blue-100 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-blue-950">
              Customer Reviews
            </h2>
            <p className="text-xs text-slate-500">
              See what shoppers say or leave your own rating
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
            {reviews.length} review(s)
          </span>
        </div>
                  <form onSubmit={handlePostReview} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Your name"
              className="px-4 py-2.5 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="px-4 py-2.5 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={5}>★★★★★ (5 / 5)</option>
              <option value={4}>★★★★☆ (4 / 5)</option>
              <option value={3}>★★★☆☆ (3 / 5)</option>
              <option value={2}>★★☆☆☆ (2 / 5)</option>
              <option value={1}>★☆☆☆☆ (1 / 5)</option>
            </select>
          </div>
                  <textarea
            rows={2}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Write your review..."
            className="w-full px-4 py-2.5 rounded-2xl bg-blue-50/60 border border-blue-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="submit"
            disabled={submittingReview}
            className="w-full py-3 rounded-2xl btn-blue-press font-bold text-sm"
          >
            {submittingReview ? 'Posting...' : 'Post Review'}
          </button>

          {reviewMsg && (
            <p className="text-xs font-semibold text-blue-700">{reviewMsg}</p>
          )}
        </form>
                        <div className="space-y-3 pt-2">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100"
            >
              <div className="flex items-center justify-between">
                <p className="font-bold text-blue-950 text-sm">
                  {rev.reviewer_name}
                </p>
                <span className="text-xs font-bold text-amber-500">
                  {'★'.repeat(rev.rating || 5)}
                </span>
              </div>
              <p className="text-xs text-slate-700 mt-1">{rev.comment}</p>
            </div>
          ))}
        </div>
      </section>
                 {totalItems > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 max-w-2xl mx-auto">
          <Link
            href="/checkout"
            className="flex items-center justify-between px-5 py-3.5 rounded-2xl btn-blue-press shadow-xl"
          >
                          <div>
              <p className="text-xs text-blue-100 font-medium">
                {totalItems} item(s) selected
              </p>
              <p className="text-base font-extrabold">
                Subtotal: KES {subtotal.toLocaleString()}
              </p>
            </div>
            <span className="px-4 py-2 rounded-xl bg-white text-blue-700 font-extrabold text-xs sm:text-sm">
              Proceed to Payments →
            </span>
          </Link>
        </div>
      )}
                    </div>
  );
}
