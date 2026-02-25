import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Edit2, Trash2, X, Tag, TrendingDown, TrendingUp, Shield } from 'lucide-react';
import { categoryService } from '../services/transactionService';

const ICONS = ['🛒', '🍽️', '🚗', '⚡', '🎬', '💊', '💼', '💻', '🛍️', '💪', '🏠', '✈️', '📚', '🎵', '🐾', '💰', '🏆', '🎓', '🏡', '🔧'];

const COLORS = [
  { label: 'Orange', badge: 'bg-orange-100 text-orange-800' },
  { label: 'Pink', badge: 'bg-pink-100 text-pink-800' },
  { label: 'Purple', badge: 'bg-purple-100 text-purple-800' },
  { label: 'Blue', badge: 'bg-blue-100 text-blue-800' },
  { label: 'Red', badge: 'bg-red-100 text-red-800' },
  { label: 'Yellow', badge: 'bg-yellow-100 text-yellow-800' },
  { label: 'Green', badge: 'bg-green-100 text-green-800' },
  { label: 'Teal', badge: 'bg-teal-100 text-teal-800' },
  { label: 'Indigo', badge: 'bg-indigo-100 text-indigo-800' },
  { label: 'Cyan', badge: 'bg-cyan-100 text-cyan-800' },
];

const getColorForName = (name) => {
  const map = {
    Groceries: COLORS[0], Dining: COLORS[1], Transportation: COLORS[2],
    Utilities: COLORS[3], Entertainment: COLORS[4], Healthcare: COLORS[5],
    Salary: COLORS[6], Freelance: COLORS[7], Shopping: COLORS[8], Fitness: COLORS[9],
  };
  return (map[name] || COLORS[Math.abs([...name].reduce((s, c) => s + c.charCodeAt(0), 0)) % COLORS.length]).badge;
};

const EMPTY_FORM = { name: '', description: '', icon: '🛒', categoryType: 'Expense' };

const CategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [deleteConfirm, setDeleteConfirm] = useState(null); // id to delete
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await categoryService.getAll();
      setCategories(res.data.data || []);
      setError(null);
    } catch (err) {
      setError('Failed to load categories.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredCategories = useMemo(() => {
    if (!search) return categories;
    const q = search.toLowerCase();
    return categories.filter(c =>
      c.name?.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q)
    );
  }, [categories, search]);

  const openAdd = (defaultType = 'Expense') => {
    setEditingCategory(null);
    setFormData({ ...EMPTY_FORM, categoryType: defaultType });
    setFormError(null);
    setShowModal(true);
  };

  const openEdit = (cat) => {
    setEditingCategory(cat);
    setFormData({ name: cat.name, description: cat.description, icon: cat.icon || '🛒', categoryType: cat.categoryType || 'Expense' });
    setFormError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setFormError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      // Client-side duplicate check:
      // - Cannot create a name that matches a system/default category
      // - Cannot create a name that matches another custom category of this user
      const duplicate = categories.find(
        c => c.name.trim().toLowerCase() === formData.name.trim().toLowerCase() &&
             (!editingCategory || c.id !== editingCategory.id)
      );
      if (duplicate) {
        setFormError(
          duplicate.isSystem
            ? `"${formData.name}" is a default category and cannot be duplicated.`
            : `You already have a custom category named "${formData.name}".`
        );
        setSubmitting(false);
        return;
      }
      if (editingCategory) {
        await categoryService.update(editingCategory.id, {
          id: editingCategory.id,
          name: formData.name,
          description: formData.description,
          icon: formData.icon,
          categoryType: formData.categoryType,
        });
      } else {
        await categoryService.create({
          name: formData.name,
          description: formData.description,
          icon: formData.icon,
          categoryType: formData.categoryType,
        });
      }
      closeModal();
      await loadCategories();
    } catch (err) {
      const msg = err?.response?.data?.message;
      setFormError(msg || (editingCategory ? 'Failed to update category.' : 'Failed to create category.'));
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setDeleting(true);
    try {
      await categoryService.delete(id);
      setDeleteConfirm(null);
      await loadCategories();
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Categories</h1>
            <p className="text-gray-500 text-sm mt-1">
              {filteredCategories.length} of {categories.length} categories
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => openAdd('Expense')}
              className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              <Plus size={20} />
              Add Category
            </button>
          </div>
        </div>
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {/* Search */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search categories..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500" />
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <Tag size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">
              {search ? 'No categories match your search.' : 'No categories yet. Create your first one!'}
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {['Expense', 'Income'].map(type => {
              const sectionCats = filteredCategories.filter(c => (c.categoryType || 'Expense') === type);
              if (sectionCats.length === 0 && !search) return null;
              const isExpense = type === 'Expense';
              return (
                <div key={type}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`p-2 rounded-lg ${isExpense ? 'bg-red-100' : 'bg-green-100'}`}>
                      {isExpense
                        ? <TrendingDown size={18} className="text-red-600" />
                        : <TrendingUp size={18} className="text-green-600" />}
                    </div>
                    <h2 className={`text-lg font-bold ${isExpense ? 'text-red-700' : 'text-green-700'}`}>
                      {type} Categories
                      <span className="ml-2 text-sm font-normal text-gray-400">({sectionCats.length})</span>
                    </h2>
                  </div>
                  {sectionCats.length === 0 ? (
                    <div className="bg-white rounded-xl border border-dashed border-gray-200 p-8 text-center">
                      <p className="text-gray-400 text-sm">No {type.toLowerCase()} categories found.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {sectionCats.map(cat => (
                        <div
                          key={cat.id}
                          className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col gap-3 hover:shadow-md transition-shadow"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className="text-3xl leading-none">{cat.icon || '🏷️'}</div>
                              <div>
                                <h3 className="font-semibold text-gray-900 text-sm">{cat.name}</h3>
                                <div className="flex items-center gap-1.5 mt-1">
                                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                                    isExpense ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                                  }`}>
                                    {type}
                                  </span>
                                  {cat.isSystem && (
                                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                                      <Shield size={10} /> Default
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            {!cat.isSystem && (
                              <div className="flex gap-1">
                                <button
                                  onClick={() => openEdit(cat)}
                                  className="p-1.5 hover:bg-blue-50 text-gray-400 hover:text-blue-500 rounded-lg transition-colors"
                                  title="Edit"
                                >
                                  <Edit2 size={15} />
                                </button>
                                <button
                                  onClick={() => setDeleteConfirm(cat.id)}
                                  className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-lg transition-colors"
                                  title="Delete"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            )}
                          </div>
                          {cat.description && (
                            <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{cat.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 text-sm">{formError}</p>
                </div>
              )}

              {/* Category Type toggle — always visible */}
              <div>
                <div className="flex rounded-lg overflow-hidden border border-gray-200">
                  <button
                    type="button"
                    onClick={() => setFormData(f => ({ ...f, categoryType: 'Expense' }))}
                    className={`flex-1 py-2 text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      formData.categoryType === 'Expense' ? 'bg-red-500 text-white' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <TrendingDown size={14} /> Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData(f => ({ ...f, categoryType: 'Income' }))}
                    className={`flex-1 py-2 text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                      formData.categoryType === 'Income' ? 'bg-green-500 text-white' : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <TrendingUp size={14} /> Income
                  </button>
                </div>
              </div>

              {/* Icon picker */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Icon</label>
                <div className="flex flex-wrap gap-2">
                  {ICONS.map(icon => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setFormData(f => ({ ...f, icon }))}
                      className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-colors border ${
                        formData.icon === icon
                          ? 'border-blue-400 bg-blue-50'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Name *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Groceries"
                  value={formData.name}
                  onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Optional description..."
                  value={formData.description}
                  onChange={e => setFormData(f => ({ ...f, description: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex-1 py-2 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 ${
                    formData.categoryType === 'Income' ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'
                  }`}
                >
                  {submitting ? 'Saving...' : editingCategory ? 'Save Changes' : 'Add Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm !== null && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-full bg-red-100">
                <Trash2 size={20} className="text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Delete Category</h3>
                <p className="text-sm text-gray-500">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete{' '}
              <strong>{categories.find(c => c.id === deleteConfirm)?.name}</strong>?
              Any transactions in this category may be affected.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={deleting}
                className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoriesPage;
