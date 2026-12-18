"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminToast from "../_components/AdminToast";

type Product = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  condition: string;
  auctions?: { id: string; status: string }[];
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [search, setSearch] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [condition, setCondition] = useState("Brand New");

  async function loadProducts() {
    try {
      const response = await fetch("/api/admin/products");
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not load products.");
        return;
      }

      setProducts(data.products || []);
    } catch {
      setMessage("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function resetForm() {
    setName("");
    setDescription("");
    setImageUrl("");
    setImageFile(null);
    setImagePreview("");
    setCondition("Brand New");
    setEditingId(null);
  }

  function startEditing(product: Product) {
    setEditingId(product.id);
    setName(product.name);
    setDescription(product.description);
    setImageUrl(product.imageUrl || "");
    setImageFile(null);
    setImagePreview(product.imageUrl || "");
    setCondition(product.condition);
    setMessage("");
    setShowProductModal(true);
  }

  function openAddProduct() {
    resetForm();
    setMessage("");
    setShowProductModal(true);
  }

  function closeProductModal() {
    resetForm();
    setMessage("");
    setShowProductModal(false);
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      let uploadedImageUrl = imageUrl;

      if (imageFile) {
        const uploadData = new FormData();
        uploadData.append("file", imageFile);

        const uploadResponse = await fetch("/api/admin/products/upload", {
          method: "POST",
          body: uploadData,
        });
        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok) {
          setMessage(uploadResult.message || "Could not upload the image.");
          return;
        }

        uploadedImageUrl = uploadResult.imageUrl;
      }

      const response = await fetch(
        editingId
          ? `/api/admin/products/${editingId}`
          : "/api/admin/products",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            description,
            imageUrl: uploadedImageUrl,
            condition,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not save product.");
        return;
      }

      setMessage(editingId ? "Product updated successfully." : "Product created successfully.");
      resetForm();
      setShowProductModal(false);
      await loadProducts();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }

  }

  async function deleteProduct(id: string) {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    setMessage("");

    try {
      const response = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Could not delete product.");
        return;
      }

      setMessage("Product deleted successfully.");
      await loadProducts();
    } catch {
      setMessage("Unable to connect to the server.");
    }
  }

  const filteredProducts = products.filter((product) => {
    const searchText = search.trim().toLowerCase();
    return (
      !searchText ||
      product.name.toLowerCase().includes(searchText) ||
      product.description.toLowerCase().includes(searchText) ||
      product.condition.toLowerCase().includes(searchText)
    );
  });

  return (
    <main className="min-h-screen bg-[#f8f8f6] px-5 py-10 text-[#172033] md:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#a17b35]">
              BidPoint Administration
            </p>
            <h1 className="mt-2 text-3xl font-bold">Product Management</h1>
            <p className="mt-2 text-sm text-gray-500">
              Add, update and manage products available for auction.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={openAddProduct}
              className="rounded-xl bg-[#c69a45] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#b78b39]"
            >
              + Add Product
            </button>
            <Link
              href="/admin"
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold hover:bg-gray-50"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>

        {showProductModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4">
            <section className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#a17b35]">
                    {editingId ? "Update Product" : "New Product"}
                  </p>
                  <h2 className="text-2xl font-bold">
                    {editingId ? "Edit Product" : "Add Product"}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Enter the product information below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeProductModal}
                  className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100"
                  aria-label="Close product window"
                >
                  ✕
                </button>
              </div>

              <AdminToast
                message={message}
                tone="info"
                onDismiss={() => setMessage("")}
              />

              <form onSubmit={saveProduct} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Product Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Samsung Galaxy S25"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#b38b43]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Description
                  </label>
                  <textarea
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the product..."
                    rows={4}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#b38b43]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Product Image
                  </label>

                  {imagePreview && (
                    <div className="mb-3 h-44 overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
                      <img
                        src={imagePreview}
                        alt="Product preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setImageFile(file);
                      setImagePreview(file ? URL.createObjectURL(file) : imageUrl);
                    }}
                    className="block w-full rounded-xl border border-gray-200 px-3 py-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#f7f2e8] file:px-4 file:py-2 file:font-semibold file:text-[#76591f]"
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    JPG, PNG, WEBP or GIF. Maximum 4 MB.
                  </p>

                  <div className="my-4 flex items-center gap-3 text-xs text-gray-400">
                    <span className="h-px flex-1 bg-gray-200" />
                    OR
                    <span className="h-px flex-1 bg-gray-200" />
                  </div>

                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      if (!imageFile) setImagePreview(e.target.value);
                    }}
                    placeholder="Paste an image URL"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#b38b43]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Product Condition
                  </label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#b38b43]"
                  >
                    <option>Brand New</option>
                    <option>Like New</option>
                    <option>Used - Excellent</option>
                    <option>Used - Good</option>
                    <option>Refurbished</option>
                  </select>
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">
                  <button
                    type="button"
                    onClick={closeProductModal}
                    className="rounded-xl border border-gray-200 px-5 py-3 font-semibold hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#172033] px-6 py-3 font-semibold text-white transition hover:bg-[#263957] disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Update Product"
                        : "Add Product"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        <div>
          <section>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">Products</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {products.length} product(s) registered
                </p>
              </div>

              <div className="mb-5">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products by name, description or condition..."
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#b38b43]"
                />
              </div>

              <button
                onClick={loadProducts}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50"
              >
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-gray-500">
                Loading products...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
                <p className="text-lg font-semibold">No products found</p>
                <p className="mt-2 text-sm text-gray-500">
                  Try another search or add a new product.
                </p>
              </div>
            ) : (
              <div className="max-h-[calc(100vh-245px)] space-y-4 overflow-y-auto pr-2">
                {filteredProducts.map((product) => (
                  <article
                    key={product.id}
                    className="flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row"
                  >
                    <div className="h-36 w-full shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:w-36">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-gray-400">
                          No image
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-bold">{product.name}</h3>
                          <p className="mt-1 text-sm text-gray-500">
                            {product.condition}
                          </p>
                        </div>

                        <span className="rounded-full bg-[#f7f2e8] px-3 py-1 text-xs font-semibold text-[#8a682c]">
                          {(product.auctions || []).length} auction(s)
                        </span>
                      </div>

                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-600">
                        {product.description}
                      </p>

                      <div className="mt-5 flex flex-wrap gap-3">
                        <button
                          onClick={() => startEditing(product)}
                          className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold hover:bg-gray-50"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteProduct(product.id)}
                          className="rounded-lg border border-red-100 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}