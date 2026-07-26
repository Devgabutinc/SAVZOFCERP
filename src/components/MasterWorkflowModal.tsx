import React, { useState } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  MoveUp, 
  MoveDown, 
  Edit2, 
  Check, 
  RotateCcw, 
  Settings2, 
  Sparkles,
  Layers
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { KanbanStage } from '../types';

interface MasterWorkflowModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MasterWorkflowModal: React.FC<MasterWorkflowModalProps> = ({
  isOpen,
  onClose
}) => {
  const { 
    kanbanStages, 
    addKanbanStage, 
    updateKanbanStage, 
    deleteKanbanStage, 
    reorderKanbanStages 
  } = useERP();

  const [editingStageId, setEditingStageId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  // New Stage form state
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('bg-slate-100 text-slate-800 border-slate-300');

  if (!isOpen) return null;

  const colorOptions = [
    { label: 'Slate Neutral', value: 'bg-slate-100 text-slate-800 border-slate-300' },
    { label: 'Amber Warning', value: 'bg-amber-100 text-amber-800 border-amber-300' },
    { label: 'Orange Cutting', value: 'bg-orange-100 text-orange-800 border-orange-300' },
    { label: 'Indigo Embroidery', value: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
    { label: 'Blue Sewing', value: 'bg-blue-100 text-blue-800 border-blue-300' },
    { label: 'Purple Sablon', value: 'bg-purple-100 text-purple-800 border-purple-300' },
    { label: 'Teal QC', value: 'bg-teal-100 text-teal-800 border-teal-300' },
    { label: 'Cyan Packaging', value: 'bg-cyan-100 text-cyan-800 border-cyan-300' },
    { label: 'Emerald Delivery', value: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  ];

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const updated = [...kanbanStages];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    reorderKanbanStages(updated);
  };

  const handleMoveDown = (index: number) => {
    if (index === kanbanStages.length - 1) return;
    const updated = [...kanbanStages];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    reorderKanbanStages(updated);
  };

  const startEdit = (stage: KanbanStage) => {
    setEditingStageId(stage.id);
    setEditName(stage.name);
    setEditColor(stage.color);
  };

  const saveEdit = (stageId: string) => {
    if (!editName.trim()) return;
    updateKanbanStage(stageId, {
      name: editName.trim(),
      color: editColor
    });
    setEditingStageId(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addKanbanStage(newName.trim(), newColor);
    setNewName('');
    setIsAdding(false);
  };

  const handleResetDefault = () => {
    if (confirm('Atur ulang seluruh workflow ke standar SAVZ.OFC (Backlog > Material > Potong > Bordir > Jahit > Finishing/QC > Delivery)?')) {
      const defaultStages: KanbanStage[] = [
        { id: 'stage-backlog', name: '1. Backlog / Order', color: 'bg-slate-100 text-slate-800 border-slate-300', order: 1 },
        { id: 'stage-material', name: '2. Material Purchase', color: 'bg-amber-100 text-amber-800 border-amber-300', order: 2 },
        { id: 'stage-potong', name: '3. Potong', color: 'bg-orange-100 text-orange-800 border-orange-300', order: 3 },
        { id: 'stage-bordir', name: '4. Bordir', color: 'bg-indigo-100 text-indigo-800 border-indigo-300', order: 4 },
        { id: 'stage-jahit', name: '5. Jahit', color: 'bg-blue-100 text-blue-800 border-blue-300', order: 5 },
        { id: 'stage-qc', name: '6. Finishing / QC', color: 'bg-teal-100 text-teal-800 border-teal-300', order: 6 },
        { id: 'stage-done', name: '7. Delivery / Kirim', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', order: 7 },
      ];
      reorderKanbanStages(defaultStages);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Settings2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <span>Master Workflow Produksi Manager</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Kelola nama, urutan tahapan (1..N), badge warna, serta tambah/hapus workflow produksi secara dinamis.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Header Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Layers className="w-4 h-4 text-amber-400" />
            <span>Total Tahapan: <strong className="text-amber-300">{kanbanStages.length} Process Stage</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetDefault}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Kembalikan urutan workflow ke standar SAVZ.OFC"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Reset Standar (1..7)</span>
            </button>

            <button
              onClick={() => setIsAdding(!isAdding)}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Stage</span>
            </button>
          </div>
        </div>

        {/* Add Stage Form */}
        {isAdding && (
          <form onSubmit={handleAddSubmit} className="bg-slate-950 p-4 rounded-xl border border-amber-500/30 space-y-3">
            <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Tambah Tahapan Workflow Baru</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">Nama Tahapan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 3. Sablon / DTF"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">Theme Warna</label>
                <select
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {colorOptions.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1 text-slate-400 hover:text-white text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold"
              >
                Simpan Stage Baru
              </button>
            </div>
          </form>
        )}

        {/* Workflow Stages Sequence List */}
        <div className="space-y-2">
          {kanbanStages.map((stage, idx) => {
            const isEditing = editingStageId === stage.id;

            return (
              <div 
                key={stage.id}
                className="bg-slate-950 p-3 rounded-xl border border-slate-800 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                {/* Left: Sequence Number & Name */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 text-amber-400 font-mono font-bold text-xs flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>

                  {isEditing ? (
                    <div className="flex-1 flex flex-col sm:flex-row items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 bg-slate-900 border border-amber-500 text-white rounded-lg px-3 py-1 text-xs focus:outline-none"
                      />
                      <select
                        value={editColor}
                        onChange={(e) => setEditColor(e.target.value)}
                        className="bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded-lg px-2 py-1"
                      >
                        {colorOptions.map(c => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <span className={`w-3 h-3 rounded-full shrink-0 ${stage.color.split(' ')[0]}`}></span>
                      <span className="font-bold text-white text-sm truncate">{stage.name}</span>
                    </div>
                  )}
                </div>

                {/* Right: Actions (Move Up / Down, Edit, Delete) */}
                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                  {isEditing ? (
                    <button
                      onClick={() => saveEdit(stage.id)}
                      className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Simpan</span>
                    </button>
                  ) : (
                    <>
                      {/* Move Up */}
                      <button
                        onClick={() => handleMoveUp(idx)}
                        disabled={idx === 0}
                        className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg border border-slate-800 transition-colors"
                        title="Naikkan Urutan (Move Up)"
                      >
                        <MoveUp className="w-3.5 h-3.5 text-amber-400" />
                      </button>

                      {/* Move Down */}
                      <button
                        onClick={() => handleMoveDown(idx)}
                        disabled={idx === kanbanStages.length - 1}
                        className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg border border-slate-800 transition-colors"
                        title="Turunkan Urutan (Move Down)"
                      >
                        <MoveDown className="w-3.5 h-3.5 text-amber-400" />
                      </button>

                      {/* Edit Name */}
                      <button
                        onClick={() => startEdit(stage)}
                        className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800 transition-colors"
                        title="Edit Nama / Warna Stage"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-blue-400" />
                      </button>

                      {/* Delete Stage */}
                      {kanbanStages.length > 2 && (
                        <button
                          onClick={() => {
                            if (confirm(`Hapus stage "${stage.name}"?`)) {
                              deleteKanbanStage(stage.id);
                            }
                          }}
                          className="p-1.5 bg-slate-900 hover:bg-rose-950/40 text-slate-500 hover:text-rose-400 rounded-lg border border-slate-800 transition-colors"
                          title="Hapus Stage"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>

              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-3 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
          >
            Selesai
          </button>
        </div>

      </div>
    </div>
  );
};
