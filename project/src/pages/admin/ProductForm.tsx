import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Loader2,

  AlertCircle,
  Trash2,
  ImagePlus,
} from 'lucide-react';
import {
  createProduct,
  updateProduct,
  deleteProduct,
  fetchAllProductsAdmin,
  type ProductInput,
  type ProductRow,
} from '../../lib/products';
import { supabase } from '../../lib/supabase';
import { categories } from '../../data/store';

const badges = ['', 'New', 'Best Seller', 'Trending', 'Limited'];

type FormState = {
  name: string;
  category: string;
  price: string;
  old_price: string;
  rating: string;
  reviews: string;
  badge: string;
  discount: string;
  image: string;
  hover_image: string;
  description: string;
  is_active: boolean;
};

const emptyForm: FormState = {
  name: '',
  category: categories[0].name,
  price: '',
  old_price: '',
  rating: '5',
  reviews: '0',
  badge: 'New',
  discount: '',
  image: '',
  hover_image: '',
  description: '',
  is_active: true,
};

function toForm(p: ProductRow): FormState {
  return {
    name: p.name,
    category: p.category,
    price: String(p.price),
    old_price: p.old_price ? String(p.old_price) : '',
    rating: String(p.rating),
    reviews: String(p.reviews),
    badge: p.badge ?? '',
    discount: p.discount ? String(p.discount) : '',
    image: p.image,
    hover_image: p.hover_image ?? '',
    description: p.description ?? '',
    is_active: p.is_active,
  };
}

function toInput(f: FormState): ProductInput {
  return {
    name: f.name.trim(),
    category: f.category,
    price: parseFloat(f.price) || 0,
    old_price: f.old_price ? parseFloat(f.old_price) : null,
    rating: parseFloat(f.rating) || 5,
    reviews: parseInt(f.reviews, 10) || 0,
    badge: f.badge || null,
    discount: f.discount ? parseInt(f.discount, 10) : null,
    image: f.image.trim(),
    hover_image: f.hover_image.trim() || null,
    description: f.description.trim() || null,
    is_active: f.is_active,
  };
}

export default function ProductForm({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(mode === 'create');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingHover, setUploadingHover] = useState(false);
  const [previews, setPreviews] = useState<
    Partial<Record<'image' | 'hover_image', string>>
  >({});
  const [previewError, setPreviewError] = useState('');
  const localPreviewUrls = useRef<
    Partial<Record<'image' | 'hover_image', string>>
  >({});

  useEffect(() => {
    const previewUrls = localPreviewUrls;
    return () => {
      Object.values(previewUrls.current).forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  useEffect(() => {
    if (mode !== 'edit') return;
    let active = true;
    setLoaded(false);
    setError('');
    fetchAllProductsAdmin()
      .then((rows) => {
        if (!active) return;
        const found = rows.find((r) => r.id === parseInt(id ?? '0', 10));
        if (found) setForm(toForm(found));
        else setError('Product not found.');
      })
      .catch((e) => {
        if (active) {
          setError(e instanceof Error ? e.message : 'Failed to load product.');
        }
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [mode, id]);

  const clearPreview = (field: 'image' | 'hover_image') => {
    const localUrl = localPreviewUrls.current[field];
    if (localUrl) {
      URL.revokeObjectURL(localUrl);
      delete localPreviewUrls.current[field];
    }
    setPreviews((current) => ({ ...current, [field]: undefined }));
  };

  const update = (field: keyof FormState, value: string | boolean) => {
    if (field === 'image' || field === 'hover_image') clearPreview(field);
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const uploadImage = async (file: File, field: 'image' | 'hover_image') => {
    if (!file.type.startsWith('image/')) {
      setError('Choose a valid image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }

    const setUploading = field === 'image' ? setUploadingImage : setUploadingHover;
    const localUrl = URL.createObjectURL(file);
    const previousUrl = localPreviewUrls.current[field];
    if (previousUrl) URL.revokeObjectURL(previousUrl);
    localPreviewUrls.current[field] = localUrl;
    setPreviews((current) => ({ ...current, [field]: localUrl }));
    setPreviewError('');
    setUploading(true);
    setError('');

    try {
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
      const filePath = `products/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath);

      update(field, data.publicUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed.';
      setError(
        message.toLowerCase().includes('row-level security')
          ? 'Upload failed: this account is not authorized for product image uploads.'
          : `Upload failed: ${message}`
      );
    } finally {
      setUploading(false);
    }
  };

  const validate = (): boolean => {
    const e: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.price) e.price = 'Price is required';
    else if (parseFloat(form.price) < 0) e.price = 'Price must be positive';
    if (!form.image.trim()) e.image = 'Image is required';
    else if (!/^https?:\/\//.test(form.image.trim()))
      e.image = 'Upload an image or enter a valid http(s) URL';
    if (form.old_price && parseFloat(form.old_price) <= parseFloat(form.price))
      e.old_price = 'Old price should be higher than price';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (uploadingImage || uploadingHover) {
      setError('Wait for the image uploads to finish before saving.');
      return;
    }
    if (!validate()) return;

    setSaving(true);
    try {
      const input = toInput(form);
      if (mode === 'create') {
        await createProduct(input);
        navigate('/admin/products');
      } else {
        await updateProduct(parseInt(id ?? '0', 10), input);
        navigate('/admin/products');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (mode !== 'edit') return;
    if (!confirm('Delete this product? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await deleteProduct(parseInt(id ?? '0', 10));
      navigate('/admin/products');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product.');
      setDeleting(false);
    }
  };

  if (!loaded) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 size={24} className="animate-spin text-mint-dark" />
      </div>
    );
  }

  const inputClass = (field: keyof FormState) =>
    `w-full rounded-2xl border bg-white px-4 py-3 font-body text-sm text-ink outline-none transition focus:border-mint-dark ${
      errors[field] ? 'border-red-400' : 'border-mint/30'
    }`;

  const primaryPreview = previews.image || form.image;
  const hoverPreview = previews.hover_image || form.hover_image;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        to="/admin/products"
        className="inline-flex items-center gap-2 font-btn text-[11px] uppercase tracking-[0.16em] text-ink/55 transition hover:text-mint-dark"
      >
        <ArrowLeft size={14} /> Back to Products
      </Link>

      <div className="mt-4 flex items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
          {mode === 'create' ? 'Add New Product' : 'Edit Product'}
        </h1>
        {mode === 'edit' && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2.5 font-btn text-[11px] font-semibold uppercase tracking-[0.14em] text-red-600 transition hover:bg-red-100 disabled:opacity-60"
          >
            <Trash2 size={14} /> Delete
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2"
      >
        {/* Image preview + upload */}
        <div className="sm:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[200px_1fr]">
            <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-fog shadow-soft">
              {primaryPreview ? (
                <img
                  src={primaryPreview}
                  alt="Preview"
                  className="h-full w-full object-cover"
                  onLoad={() => setPreviewError('')}
                  onError={() =>
                    setPreviewError(
                      'Preview could not be loaded. Check the image URL or storage setup.'
                    )
                  }
                />
              ) : (
                <div className="grid h-full place-items-center font-body text-xs text-ink/40">
                  Image preview
                </div>
              )}
            </div>
            {previewError && (
              <p className="mt-2 font-body text-xs text-red-500 sm:col-span-2">
                {previewError}
              </p>
            )}
            <div className="flex flex-col gap-4">
              <div>
                <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
                  Primary Image *
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-mint/30 bg-white px-4 py-3 font-body text-sm text-ink transition hover:border-mint-dark">
                  <ImagePlus size={16} />
                  {uploadingImage ? 'Uploading…' : 'Choose image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingImage}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) void uploadImage(file, 'image');
                    }}
                  />
                </label>
                <input
                  type="url"
                  value={form.image}
                  onChange={(e) => update('image', e.target.value)}
                  className={`${inputClass('image')} mt-2`}
                  placeholder="or paste an image URL"
                />
                {errors.image && (
                  <p className="mt-1 font-body text-xs text-red-500">{errors.image}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
                  Hover Image <span className="text-ink/35">(optional)</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-mint/30 bg-white px-4 py-3 font-body text-sm text-ink transition hover:border-mint-dark">
                  <ImagePlus size={16} />
                  {uploadingHover ? 'Uploading…' : 'Choose image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingHover}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) void uploadImage(file, 'hover_image');
                    }}
                  />
                </label>
                <input
                  type="url"
                  value={form.hover_image}
                  onChange={(e) => update('hover_image', e.target.value)}
                  className={`${inputClass('hover_image')} mt-2`}
                  placeholder="or paste an image URL"
                />
                {hoverPreview && (
                  <img
                    src={hoverPreview}
                    alt="Hover preview"
                    className="mt-2 h-20 w-20 rounded-xl object-cover"
                    onLoad={(e) => {
                      e.currentTarget.style.display = '';
                    }}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
            Product Name *
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            className={inputClass('name')}
            placeholder="e.g. Seraphina Stiletto"
          />
          {errors.name && (
            <p className="mt-1 font-body text-xs text-red-500">{errors.name}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
            Category
          </label>
          <select
            value={form.category}
            onChange={(e) => update('category', e.target.value)}
            className={`${inputClass('category')} appearance-none`}
          >
            {categories.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
            Badge
          </label>
          <select
            value={form.badge}
            onChange={(e) => update('badge', e.target.value)}
            className={`${inputClass('badge')} appearance-none`}
          >
            {badges.map((b) => (
              <option key={b} value={b}>
                {b || 'None'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
            Price (GHS) *
          </label>
          <input
            type="number"
            min="0"
            step="1"
            value={form.price}
            onChange={(e) => update('price', e.target.value)}
            className={inputClass('price')}
            placeholder="480"
          />
          {errors.price && (
            <p className="mt-1 font-body text-xs text-red-500">{errors.price}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
            Old Price <span className="text-ink/35">(for discounts)</span>
          </label>
          <input
            type="number"
            min="0"
            step="1"
            value={form.old_price}
            onChange={(e) => update('old_price', e.target.value)}
            className={inputClass('old_price')}
            placeholder="620"
          />
          {errors.old_price && (
            <p className="mt-1 font-body text-xs text-red-500">{errors.old_price}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
            Discount % <span className="text-ink/35">(optional)</span>
          </label>
          <input
            type="number"
            min="0"
            max="90"
            value={form.discount}
            onChange={(e) => update('discount', e.target.value)}
            className={inputClass('discount')}
            placeholder="20"
          />
        </div>

        <div>
          <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
            Rating (0–5)
          </label>
          <input
            type="number"
            min="0"
            max="5"
            step="0.5"
            value={form.rating}
            onChange={(e) => update('rating', e.target.value)}
            className={inputClass('rating')}
          />
        </div>

        <div>
          <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
            Reviews count
          </label>
          <input
            type="number"
            min="0"
            value={form.reviews}
            onChange={(e) => update('reviews', e.target.value)}
            className={inputClass('reviews')}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block font-btn text-[11px] uppercase tracking-[0.16em] text-ink/60">
            Description <span className="text-ink/35">(optional)</span>
          </label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            className={`${inputClass('description')} resize-none`}
            placeholder="Handcrafted from premium materials…"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => update('is_active', e.target.checked)}
              className="h-5 w-5 rounded border-mint/40 text-mint-dark focus:ring-mint-dark"
            />
            <span className="font-body text-sm text-ink">
              Active <span className="text-ink/45">(visible on storefront)</span>
            </span>
          </label>
        </div>

        {error && (
          <div className="sm:col-span-2 flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 font-body text-xs text-red-600">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="sm:col-span-2 flex gap-3">
          <button
            type="submit"
            disabled={saving || uploadingImage || uploadingHover}
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-70"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Save size={16} strokeWidth={1.8} />
                {mode === 'create' ? 'Create Product' : 'Save Changes'}
              </>
            )}
          </button>
          <Link to="/admin/products" className="btn-outline">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}