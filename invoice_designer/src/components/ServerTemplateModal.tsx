import React, { useEffect, useState } from 'react';
import { X, Cloud, Save, Trash2, Download, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';
import {
  TemplateListItem,
  fetchTemplates,
  fetchTemplate,
  saveTemplate,
  updateTemplate,
  deleteTemplate,
} from '../api/invoiceApi';
import { useInvoiceStore } from '../store/invoiceStore';

interface Props {
  onClose: () => void;
}

export function ServerTemplateModal({ onClose }: Props) {
  const { template, loadTemplate } = useInvoiceStore();

  const [templates, setTemplates] = useState<TemplateListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Save-current dialog state
  const [saving, setSaving] = useState(false);
  const [saveName, setSaveName] = useState(template.name || 'My Template');
  const [saveError, setSaveError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setTemplates(await fetchTemplates());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleLoad(id: number) {
    setBusyId(id);
    setActionError(null);
    try {
      const loaded = await fetchTemplate(id);
      loadTemplate(loaded);
      onClose();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this template from the server?')) return;
    setBusyId(id);
    setActionError(null);
    try {
      await deleteTemplate(id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveCurrent() {
    if (!saveName.trim()) {
      setSaveError('Template name is required');
      return;
    }
    setSaving(true);
    setSaveError(null);
    setActionError(null);
    try {
      // Check if a template with this name already exists → update it
      const existing = templates.find(
        (t) => t.name.toLowerCase() === saveName.trim().toLowerCase()
      );
      if (existing) {
        await updateTemplate(existing.id, saveName.trim(), template);
      } else {
        await saveTemplate(saveName.trim(), template);
      }
      await load();  // refresh list
      setSaveName(template.name || 'My Template');
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function formatDate(iso: string) {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        year: 'numeric', month: 'short', day: 'numeric',
      });
    } catch {
      return iso;
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="relative bg-white rounded-xl shadow-2xl w-[480px] max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-200">
          <Cloud className="w-4 h-4 text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-800 flex-1">Server Templates</h2>
          <button
            onClick={load}
            disabled={loading}
            className="p-1 rounded hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
            title="Refresh list"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Save current template section */}
        <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            Save Current Template to Server
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={saveName}
              onChange={(e) => { setSaveName(e.target.value); setSaveError(null); }}
              placeholder="Template name"
              className="flex-1 text-xs px-2.5 py-1.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSaveCurrent}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Save className="w-3 h-3" />
              )}
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
          {saveError && (
            <p className="mt-1.5 text-[10px] text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {saveError}
            </p>
          )}
        </div>

        {/* Template list */}
        <div className="flex-1 overflow-y-auto">
          {actionError && (
            <div className="mx-4 mt-3 flex items-start gap-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              {actionError}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 text-gray-400">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              <span className="text-sm">Loading templates…</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center py-12 text-gray-400 gap-2">
              <AlertCircle className="w-6 h-6 text-red-400" />
              <p className="text-sm text-red-500">Could not connect to server</p>
              <p className="text-xs text-gray-400">{error}</p>
              <button
                onClick={load}
                className="mt-1 text-xs text-blue-600 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : templates.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-gray-400 gap-1.5">
              <Cloud className="w-8 h-8" />
              <p className="text-sm">No saved templates yet</p>
              <p className="text-xs">Use "Save" above to upload your current design</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 px-3 py-2">
              {templates.map((t) => {
                const busy = busyId === t.id;
                return (
                  <li key={t.id} className="flex items-center gap-2 py-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate">{t.name}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        Updated {formatDate(t.updatedAt)}
                      </p>
                    </div>

                    <button
                      onClick={() => handleLoad(t.id)}
                      disabled={busy}
                      title="Load this template into the designer"
                      className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-medium text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Download className="w-3 h-3" />
                      )}
                      Load
                    </button>

                    <button
                      onClick={() => handleDelete(t.id)}
                      disabled={busy}
                      title="Delete this template from the server"
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
