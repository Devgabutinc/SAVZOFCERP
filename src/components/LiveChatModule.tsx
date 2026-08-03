import React, { useState, useRef, useEffect } from 'react';
import { 
  MessageSquare, 
  Send, 
  Paperclip, 
  Image as ImageIcon, 
  Hash, 
  Search, 
  Trash2, 
  CornerUpLeft, 
  X, 
  Briefcase, 
  Users, 
  ShieldCheck, 
  Bot, 
  CheckCheck, 
  Smile, 
  ChevronRight, 
  Sparkles, 
  FileText,
  Clock,
  ExternalLink,
  ZoomIn,
  MessageCircleCode
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { ChatMessage, UserRole } from '../types';
import { compressBase64Image } from '../utils/imageCompressor';

interface LiveChatModuleProps {
  initialChannelId?: string;
}

export const LiveChatModule: React.FC<LiveChatModuleProps> = ({ initialChannelId }) => {
  const { 
    currentUser, 
    chatMessages, 
    addChatMessage, 
    deleteChatMessage, 
    clearChannelMessages,
    projects, 
    userRole,
    customerSessions,
    updateCustomerSessionStatus,
    saveCustomerSession,
    deleteCustomerSession
  } = useERP();

  const [activeChannelId, setActiveChannelId] = useState<string>(initialChannelId || 'general');
  const [messageText, setMessageText] = useState<string>('');
  const [attachment, setAttachment] = useState<{ url: string; name: string } | null>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [channelSearch, setChannelSearch] = useState<string>('');
  const [isMobileListOpen, setIsMobileListOpen] = useState<boolean>(false);
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const [customerSessionFilter, setCustomerSessionFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Role Restriction Helper: Only Owner & Admin can view or reply to public customer live chat
  const isOwnerOrAdmin = currentUser?.role === 'Owner' || currentUser?.role === 'Admin' || userRole === 'Owner' || userRole === 'Admin';

  // System Channels Definition (Internal Team Channels)
  const systemChannels = [
    { 
      id: 'general', 
      name: 'general', 
      title: 'Diskusi Umum & Tim', 
      description: 'Saluran koordinasi umum antar divisi SAVZ.OFC',
      icon: Hash,
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/20'
    },
    { 
      id: 'produksi', 
      name: 'produksi', 
      title: 'Workshop & Produksi', 
      description: 'Koordinasi pemotongan, jahit, sablon DTF/Plastisol & bordir',
      icon: Hash,
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/20'
    },
    { 
      id: 'keuangan', 
      name: 'keuangan', 
      title: 'Finance & Konfirmasi DP', 
      description: 'Konfirmasi pembayaran customer, biaya BOM & tagihan vendor',
      icon: Hash,
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    },
    { 
      id: 'vendor-mitra', 
      name: 'vendor-mitra', 
      title: 'Koordinasi Vendor & SPK', 
      description: 'Instruksi pengerjaan & pengiriman hasil maklon vendor jahit/bordir',
      icon: Hash,
      color: 'text-purple-400 bg-purple-500/10 border-purple-500/20'
    }
  ];

  // Compile individual customer chat sessions
  const compiledCustomerSessions = React.useMemo(() => {
    const sessionMap = new Map<string, {
      id: string;
      customerName: string;
      customerPhone?: string;
      status: 'OPEN' | 'CLOSED';
      createdAt: string;
      updatedAt: string;
      lastMessageText: string;
    }>();

    // 1. Populate from Firestore customerSessions
    (customerSessions || []).forEach(cs => {
      sessionMap.set(cs.id, {
        id: cs.id,
        customerName: cs.customerName || 'Pengunjung Web',
        customerPhone: cs.customerPhone,
        status: cs.status || 'OPEN',
        createdAt: cs.createdAt || new Date().toISOString(),
        updatedAt: cs.updatedAt || new Date().toISOString(),
        lastMessageText: cs.lastMessageText || ''
      });
    });

    // 2. Discover channels from chatMessages
    (chatMessages || []).forEach(m => {
      if (m && m.channelId && typeof m.channelId === 'string' && (m.channelId.startsWith('customer-') || m.channelId === 'customer-consultation')) {
        const existing = sessionMap.get(m.channelId);
        const msgTime = m.timestamp || new Date().toISOString();
        if (!existing) {
          sessionMap.set(m.channelId, {
            id: m.channelId,
            customerName: m.senderRole === 'Customer' ? m.senderName : 'Pelanggan Web',
            status: 'OPEN',
            createdAt: msgTime,
            updatedAt: msgTime,
            lastMessageText: m.text || ''
          });
        } else {
          if (new Date(msgTime).getTime() > new Date(existing.updatedAt).getTime()) {
            existing.updatedAt = msgTime;
            existing.lastMessageText = m.text || '';
          }
        }
      }
    });

    return Array.from(sessionMap.values()).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [customerSessions, chatMessages]);

  const openSessionsCount = compiledCustomerSessions.filter(s => s.status === 'OPEN').length;

  const filteredCustomerSessions = compiledCustomerSessions.filter(s => {
    if (customerSessionFilter === 'OPEN' && s.status !== 'OPEN') return false;
    if (customerSessionFilter === 'CLOSED' && s.status !== 'CLOSED') return false;
    if (channelSearch.trim()) {
      const q = channelSearch.toLowerCase();
      return (s.customerName && s.customerName.toLowerCase().includes(q)) || 
             (s.customerPhone && s.customerPhone.includes(q)) || 
             (s.lastMessageText && s.lastMessageText.toLowerCase().includes(q));
    }
    return true;
  });

  const isCustomerChat = Boolean(
    (activeChannelId && typeof activeChannelId === 'string' && activeChannelId.startsWith('customer-')) || 
    activeChannelId === 'customer-consultation' || 
    replyingTo?.senderRole === 'Customer'
  );
  const activeCustomerSession = compiledCustomerSessions.find(s => s.id === activeChannelId);

  // Visible system channels for current user
  const visibleSystemChannels = systemChannels;

  // Auto-switch away if non-Owner/Admin lands on customer chat
  useEffect(() => {
    if (!isOwnerOrAdmin && isCustomerChat) {
      setActiveChannelId('general');
    }
  }, [isOwnerOrAdmin, isCustomerChat]);

  // Active Projects as Channels
  const projectChannels = projects.map(p => ({
    id: `proj-${p.id}`,
    projectId: p.id,
    name: p.salesOrderNo || p.quotationNo || p.projectNo || p.projectName,
    title: p.projectName,
    customerName: p.customerName,
    description: `Channel khusus order ${p.projectName} (${p.customerName})`,
    icon: Briefcase,
    status: p.status,
    color: 'text-slate-300 bg-slate-800/60 border-slate-700/60'
  }));

  // Auto-scroll to bottom on new message or channel change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, activeChannelId]);

  // Current Active Channel Details
  const currentSysChannel = visibleSystemChannels.find(c => c.id === activeChannelId);
  const currentProjChannel = projectChannels.find(c => c.id === activeChannelId);
  const currentProject = projects.find(p => `proj-${p.id}` === activeChannelId);

  // Filter messages for current active channel
  const filteredMessages = chatMessages
    .filter(m => m.channelId === activeChannelId)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  // Quick Template Chips
  const quickTemplates = [
    '📦 Bahan baku sudah lengkap & siap di workshop.',
    '✅ DP 50% sudah dikonfirmasi masuk oleh Finance.',
    '🧵 SPK pengerjaan telah dikirim ke Vendor Jahit.',
    '🎨 Sablon/Bordir selesai & lolos Quality Control (QC).',
    '🚚 Pesanan sudah dipacking & dikirim via kurir.'
  ];

  // Image Upload Handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar (JPG / PNG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      const compressed = await compressBase64Image(base64, 1200, 1200, 0.7);
      setAttachment({ url: compressed, name: file.name });
    };
    reader.readAsDataURL(file);
  };

  // Send Message Handler
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!messageText.trim() && !attachment) return;

    if (isCustomerChat && !isOwnerOrAdmin) {
      alert('Akses Terbatas: Hanya Owner dan Admin CS yang berhak membalas/merespon chat dari pelanggan.');
      return;
    }

    const textToSend = messageText.trim();
    const currentAtt = attachment;
    setMessageText('');
    setAttachment(null);
    setReplyingTo(null);

    const senderName = currentUser?.name || 'Staff SAVZ';
    const senderRole = userRole || 'Owner';

    await addChatMessage({
      channelId: activeChannelId,
      projectId: currentProject?.id,
      senderId: currentUser?.id || 'user-anon',
      senderName,
      senderRole,
      text: textToSend,
      attachmentUrl: currentAtt?.url,
      attachmentName: currentAtt?.name,
      attachmentType: currentAtt ? 'IMAGE' : undefined,
      replyToId: replyingTo?.id,
      replyToText: replyingTo?.text,
      replyToSender: replyingTo?.senderName
    });

    if (isCustomerChat) {
      await saveCustomerSession({
        id: activeChannelId,
        customerName: activeCustomerSession?.customerName || 'Pelanggan Web',
        customerPhone: activeCustomerSession?.customerPhone,
        status: 'OPEN',
        createdAt: activeCustomerSession?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastMessageText: textToSend
      });
    }
  };

  // Close Customer Session
  const handleCloseSession = async () => {
    if (!activeChannelId) return;
    await updateCustomerSessionStatus(activeChannelId, 'CLOSED', currentUser?.name || 'Admin CS');
    await addChatMessage({
      channelId: activeChannelId,
      senderId: 'system',
      senderName: 'System CS',
      senderRole: 'System',
      text: `✓ Sesi konsultasi telah ditutup (Selesai) oleh ${currentUser?.name || 'Admin CS'}.`
    });
  };

  // Re-open Customer Session
  const handleReopenSession = async () => {
    if (!activeChannelId) return;
    await updateCustomerSessionStatus(activeChannelId, 'OPEN');
    await addChatMessage({
      channelId: activeChannelId,
      senderId: 'system',
      senderName: 'System CS',
      senderRole: 'System',
      text: `🔄 Sesi konsultasi dibuka kembali oleh ${currentUser?.name || 'Admin CS'}.`
    });
  };

  // Delete Customer Session & messages (Permanent delete)
  const handleDeleteSession = async (sessionId?: string, sessionName?: string) => {
    const targetId = sessionId || activeChannelId;
    if (!targetId) return;
    const name = sessionName || (activeCustomerSession ? activeCustomerSession.customerName : 'pelanggan ini');
    if (!window.confirm(`Hapus sesi chat & seluruh riwayat pesan dengan ${name}? Sesi akan dihapus permanen agar tidak menumpuk.`)) {
      return;
    }
    await deleteCustomerSession(targetId);
    if (targetId === activeChannelId) {
      setActiveChannelId('general');
    }
  };

  // Clear Channel Messages (Bersihkan Isi Chat Channel)
  const handleClearChannelMessages = async () => {
    if (!activeChannelId) return;
    if (!window.confirm(`Bersihkan seluruh isi pesan pada saluran ini? Pesan akan dihapus permanen.`)) {
      return;
    }
    await clearChannelMessages(activeChannelId);
  };

  // Sender Badge Color Helper
  const getRoleBadgeClass = (role: string) => {
    switch (role) {
      case 'Owner':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'Finance':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'Vendor':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'Karyawan Jahit':
      case 'Karyawan Sablon':
      case 'Karyawan Bordir':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'Customer':
        return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  // Date Separator Helper
  const formatDateLabel = (isoString: string) => {
    const d = new Date(isoString);
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    if (isToday) return 'Hari Ini';
    if (isYesterday) return 'Kemarin';
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Unread badge counter helper per channel
  const getChannelMessageCount = (channelId: string) => {
    return chatMessages.filter(m => m.channelId === channelId).length;
  };

  return (
    <div className="h-[calc(100vh-6.5rem)] flex flex-col md:flex-row bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
      
      {/* LEFT SIDEBAR: Channel & Order Navigator */}
      <div className={`w-full md:w-80 bg-slate-950 border-r border-slate-800 flex flex-col shrink-0 ${isMobileListOpen ? 'block' : 'hidden md:flex'}`}>
        
        {/* Header Navigator */}
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-white text-sm">Live Chat ERP</h2>
              <p className="text-[11px] text-slate-400">Diskusi Tim & Project Live</p>
            </div>
          </div>
          <button 
            onClick={() => setIsMobileListOpen(false)}
            className="md:hidden p-1.5 text-slate-400 hover:text-white bg-slate-900 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-3 border-b border-slate-800/60">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input 
              type="text"
              placeholder="Cari saluran / order..."
              value={channelSearch}
              onChange={(e) => setChannelSearch(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Scrollable Channels List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-4">
          
          {/* Section 0: Live Chat Pelanggan Web (Owner & Admin only) */}
          {isOwnerOrAdmin && (
            <div className="space-y-1.5 pb-2 border-b border-slate-800/80">
              <div className="px-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <MessageCircleCode className="w-4 h-4 text-amber-400" />
                  <span className="text-[10px] font-mono font-bold uppercase text-amber-400 tracking-wider">
                    Pelanggan Web ({compiledCustomerSessions.length})
                  </span>
                </div>
                {openSessionsCount > 0 && (
                  <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold rounded-md animate-pulse">
                    {openSessionsCount} Active
                  </span>
                )}
              </div>

              {/* Session Filter Tabs */}
              <div className="px-1 flex gap-1 text-[10px]">
                <button
                  type="button"
                  onClick={() => setCustomerSessionFilter('ALL')}
                  className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                    customerSessionFilter === 'ALL' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerSessionFilter('OPEN')}
                  className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                    customerSessionFilter === 'OPEN' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  🟢 Open ({openSessionsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerSessionFilter('CLOSED')}
                  className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                    customerSessionFilter === 'CLOSED' ? 'bg-slate-700 text-slate-200 font-bold' : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  🔴 Closed
                </button>
              </div>

              {/* Customer Chat Session List */}
              {filteredCustomerSessions.length === 0 ? (
                <p className="px-3 py-2 text-[11px] text-slate-500 italic">Belum ada percakapan pelanggan.</p>
              ) : (
                filteredCustomerSessions.map(session => {
                  const isActive = activeChannelId === session.id;
                  const isClosed = session.status === 'CLOSED';
                  return (
                    <div
                      key={session.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setActiveChannelId(session.id);
                        setIsMobileListOpen(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          setActiveChannelId(session.id);
                          setIsMobileListOpen(false);
                        }
                      }}
                      className={`w-full flex flex-col p-2.5 rounded-xl text-left transition-all text-xs cursor-pointer ${
                        isActive 
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/10' 
                          : 'text-slate-300 hover:bg-slate-900/80 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-bold truncate text-xs">
                          💬 {session.customerName}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                            isClosed 
                              ? (isActive ? 'bg-slate-900 text-slate-300' : 'bg-slate-800 text-slate-400') 
                              : (isActive ? 'bg-slate-950 text-emerald-400' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30')
                          }`}>
                            {isClosed ? 'Closed' : 'Open'}
                          </span>
                          {isOwnerOrAdmin && (
                            <button
                              type="button"
                              title="Hapus sesi chat pelanggan"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSession(session.id, session.customerName);
                              }}
                              className={`p-1 rounded transition-all cursor-pointer ${
                                isActive 
                                  ? 'text-slate-900 hover:bg-slate-900 hover:text-red-400' 
                                  : 'text-slate-500 hover:text-red-400 hover:bg-red-500/10'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      {session.customerPhone && (
                        <span className={`text-[10px] ${isActive ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                          📱 {session.customerPhone}
                        </span>
                      )}
                      <p className={`text-[10px] truncate mt-0.5 ${isActive ? 'text-slate-950 font-medium' : 'text-slate-400'}`}>
                        {session.lastMessageText || 'Memulai chat...'}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Section 1: Saluran Internal */}
          <div className="space-y-1">
            <span className="px-3 text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">
              Saluran Internal Tim
            </span>
            {visibleSystemChannels
              .filter(c => c.title.toLowerCase().includes(channelSearch.toLowerCase()) || c.description.toLowerCase().includes(channelSearch.toLowerCase()))
              .map(channel => {
                const isActive = activeChannelId === channel.id;
                const msgCount = getChannelMessageCount(channel.id);
                return (
                  <button
                    key={channel.id}
                    onClick={() => {
                      setActiveChannelId(channel.id);
                      setIsMobileListOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all text-xs ${
                      isActive 
                        ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/10' 
                        : 'text-slate-300 hover:bg-slate-900/80 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Hash className={`w-4 h-4 shrink-0 ${isActive ? 'text-slate-950' : 'text-amber-400'}`} />
                      <div className="truncate">
                        <span className="block truncate font-bold">{channel.title}</span>
                        <span className={`text-[10px] block truncate ${isActive ? 'text-slate-800' : 'text-slate-500'}`}>
                          {channel.description}
                        </span>
                      </div>
                    </div>
                    {msgCount > 0 && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono shrink-0 ${
                        isActive ? 'bg-slate-950 text-amber-400 font-bold' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {msgCount}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>

          {/* Section 2: Diskusi Project / Order */}
          <div className="space-y-1 pt-2 border-t border-slate-800/60">
            <div className="px-3 flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider">
                Diskusi Order Project ({projectChannels.length})
              </span>
            </div>

            {projectChannels.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-600 italic">Belum ada project aktif.</p>
            ) : (
              projectChannels
                .filter(p => p.title.toLowerCase().includes(channelSearch.toLowerCase()) || p.name.toLowerCase().includes(channelSearch.toLowerCase()) || p.customerName.toLowerCase().includes(channelSearch.toLowerCase()))
                .map(projChan => {
                  const isActive = activeChannelId === projChan.id;
                  const msgCount = getChannelMessageCount(projChan.id);
                  return (
                    <button
                      key={projChan.id}
                      onClick={() => {
                        setActiveChannelId(projChan.id);
                        setIsMobileListOpen(false);
                      }}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all text-xs ${
                        isActive 
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/10' 
                          : 'text-slate-300 hover:bg-slate-900/80 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Briefcase className={`w-4 h-4 shrink-0 ${isActive ? 'text-slate-950' : 'text-amber-400/80'}`} />
                        <div className="truncate">
                          <span className="block truncate font-bold">{projChan.title}</span>
                          <span className={`text-[10px] block truncate ${isActive ? 'text-slate-800 font-semibold' : 'text-slate-500'}`}>
                            {projChan.name} • {projChan.customerName}
                          </span>
                        </div>
                      </div>
                      {msgCount > 0 && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono shrink-0 ${
                          isActive ? 'bg-slate-950 text-amber-400 font-bold' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {msgCount}
                        </span>
                      )}
                    </button>
                  );
                })
            )}
          </div>

        </div>

        {/* User Footer Indicator */}
        <div className="p-3 bg-slate-900/80 border-t border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="font-bold text-white truncate max-w-[140px]">{currentUser?.name || 'Staff SAVZ'}</span>
          </div>
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getRoleBadgeClass(userRole)}`}>
            {userRole}
          </span>
        </div>

      </div>

      {/* RIGHT WORKSPACE: Active Chat Window */}
      <div className="flex-1 flex flex-col h-full bg-slate-900 relative min-w-0">
        
        {/* Chat Window Header */}
        <div className="p-3.5 sm:p-4 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 truncate">
            
            {/* Mobile drawer toggle */}
            <button 
              onClick={() => setIsMobileListOpen(true)}
              className="md:hidden p-2 bg-slate-800 text-slate-300 rounded-xl cursor-pointer"
            >
              <MessageSquare className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base truncate flex items-center gap-2">
                  {activeCustomerSession ? (
                    <>
                      <MessageCircleCode className="w-5 h-5 text-amber-400 shrink-0" />
                      <span>💬 Konsultasi: {activeCustomerSession.customerName}</span>
                    </>
                  ) : currentSysChannel ? (
                    `#${currentSysChannel.title}`
                  ) : currentProjChannel ? (
                    currentProjChannel.title
                  ) : (
                    activeChannelId
                  )}
                </h3>
                {currentProject && (
                  <span className="bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border border-amber-500/30">
                    {currentProject.salesOrderNo || currentProject.quotationNo}
                  </span>
                )}
                {activeCustomerSession && (
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                    activeCustomerSession.status === 'CLOSED'
                      ? 'bg-slate-800 text-slate-400 border border-slate-700'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {activeCustomerSession.status === 'CLOSED' ? '🔴 Selesai (Closed)' : '🟢 Aktif (Open)'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate">
                {activeCustomerSession ? (
                  activeCustomerSession.customerPhone ? `Pelanggan Website • 📱 WA: ${activeCustomerSession.customerPhone}` : 'Pelanggan Website (Konsultasi Web)'
                ) : currentSysChannel ? (
                  currentSysChannel.description
                ) : currentProjChannel ? (
                  currentProjChannel.description
                ) : (
                  'Saluran komunikasi SAVZ ERP'
                )}
              </p>
            </div>
          </div>

          {/* Action Buttons in Header */}
          <div className="flex items-center gap-2 shrink-0">
            {activeCustomerSession && isOwnerOrAdmin && (
              <>
                {activeCustomerSession.customerPhone && (
                  <a
                    href={`https://wa.me/${activeCustomerSession.customerPhone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                  >
                    <span>WA Direct</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {activeCustomerSession.status === 'OPEN' ? (
                  <button
                    type="button"
                    onClick={handleCloseSession}
                    className="px-3 py-1 bg-slate-800 hover:bg-emerald-600 hover:text-white text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Tandai Selesai &</span> Close Chat
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleReopenSession}
                    className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Buka Sesi Kembali</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteSession()}
                  title="Hapus sesi chat & riwayat pesan secara permanen"
                  className="px-2.5 py-1 bg-red-500/10 hover:bg-red-600 hover:text-white text-red-400 border border-red-500/30 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Hapus Topik / Sesi</span>
                </button>
              </>
            )}

            {isOwnerOrAdmin && !activeCustomerSession && filteredMessages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChannelMessages}
                title="Bersihkan seluruh riwayat pesan di channel ini"
                className="px-2.5 py-1 bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 border border-slate-700/80 hover:border-red-500/30 rounded-lg text-xs font-medium transition-all flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Bersihkan Chat</span>
              </button>
            )}

            {currentProject && (
              <div className="hidden sm:flex items-center gap-2 shrink-0">
                <span className="text-xs text-slate-400">Customer: <strong className="text-white">{currentProject.customerName}</strong></span>
                <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold rounded-lg">
                  {currentProject.status}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Message History Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          
          {filteredMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="w-16 h-16 bg-slate-800/80 rounded-2xl flex items-center justify-center text-slate-500 border border-slate-700/60">
                <MessageSquare className="w-8 h-8 text-amber-400/80" />
              </div>
              <div className="max-w-md">
                <h4 className="text-white font-bold text-sm">Belum ada pesan di saluran ini</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Mulaikan diskusi tim atau instruksi pengerjaan dengan mengetikkan pesan di bawah ini.
                </p>
              </div>
            </div>
          ) : (
            filteredMessages.map((msg, index) => {
              const isSelf = msg.senderId === currentUser?.id || msg.senderName === currentUser?.name;
              const showDateHeader = index === 0 || formatDateLabel(msg.timestamp) !== formatDateLabel(filteredMessages[index - 1].timestamp);

              return (
                <React.Fragment key={msg.id ? `msg-${msg.id}` : `msg-idx-${index}`}>
                  
                  {/* Date Separator Header */}
                  {showDateHeader && (
                    <div className="flex items-center justify-center my-4">
                      <span className="bg-slate-950 border border-slate-800 text-slate-400 text-[10px] font-mono font-bold px-3 py-1 rounded-full shadow-sm">
                        {formatDateLabel(msg.timestamp)}
                      </span>
                    </div>
                  )}

                  {/* System Message vs Single Message Bubble */}
                  {msg.senderRole === 'System' ? (
                    <div className="flex justify-center my-2">
                      <span className="px-3 py-1 bg-slate-950/90 text-amber-300 border border-amber-500/20 rounded-full text-[11px] font-medium shadow-sm flex items-center gap-1.5">
                        {msg.text}
                      </span>
                    </div>
                  ) : (
                    <div className={`flex flex-col group ${isSelf ? 'items-end' : 'items-start'}`}>
                      
                      {/* Sender Info Line */}
                      <div className="flex items-center gap-2 mb-1 px-1">
                        <span className="text-xs font-bold text-slate-300">{msg.senderName}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${getRoleBadgeClass(msg.senderRole)}`}>
                          {msg.senderRole}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(msg.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      {/* Bubble Content */}
                      <div className={`relative max-w-lg rounded-2xl p-3.5 shadow-md text-xs leading-relaxed ${
                        isSelf 
                          ? 'bg-amber-500 text-slate-950 rounded-tr-none font-medium' 
                          : 'bg-slate-800/90 text-slate-100 rounded-tl-none border border-slate-700/80'
                      }`}>

                      {/* Quoted Reply Preview */}
                      {msg.replyToText && (
                        <div className={`mb-2 p-2 rounded-lg text-[11px] border-l-4 ${
                          isSelf ? 'bg-amber-600/30 border-slate-950 text-slate-900' : 'bg-slate-900/60 border-amber-400 text-slate-300'
                        }`}>
                          <span className="font-bold block text-[10px] opacity-80">{msg.replyToSender}</span>
                          <span className="line-clamp-2">{msg.replyToText}</span>
                        </div>
                      )}

                      {/* Attachment Preview */}
                      {msg.attachmentUrl && (
                        <div className="mb-2">
                          {msg.attachmentType === 'IMAGE' ? (
                            <div 
                              onClick={() => setZoomImage(msg.attachmentUrl!)}
                              className="relative group/img cursor-pointer rounded-xl overflow-hidden border border-black/10 bg-black/20"
                            >
                              <img 
                                src={msg.attachmentUrl} 
                                alt={msg.attachmentName || 'Lampiran'} 
                                className="max-h-60 w-full object-cover rounded-xl transition-transform duration-200 group-hover/img:scale-105" 
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                                <ZoomIn className="w-5 h-5" />
                              </div>
                            </div>
                          ) : (
                            <a 
                              href={msg.attachmentUrl} 
                              target="_blank" 
                              rel="noreferrer"
                              className="flex items-center gap-2 p-2 rounded-lg bg-black/10 hover:bg-black/20 transition-colors"
                            >
                              <FileText className="w-4 h-4" />
                              <span className="underline font-mono truncate">{msg.attachmentName || 'Unduh File'}</span>
                            </a>
                          )}
                        </div>
                      )}

                      {/* Text Content */}
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>

                      {/* Hover Quick Actions */}
                      <div className={`absolute top-2 ${isSelf ? '-left-16' : '-right-16'} opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-slate-950/90 border border-slate-800 rounded-lg p-1 shadow-lg z-10`}>
                        <button 
                          onClick={() => setReplyingTo(msg)}
                          title="Balas pesan"
                          className="p-1 text-slate-400 hover:text-amber-400 rounded cursor-pointer"
                        >
                          <CornerUpLeft className="w-3.5 h-3.5" />
                        </button>
                        {(isSelf || isOwnerOrAdmin) && (
                          <button 
                            onClick={() => deleteChatMessage(msg.id)}
                            title="Hapus pesan"
                            className="p-1 text-slate-400 hover:text-rose-400 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  )}
                </React.Fragment>
              );
            })
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Canned Responses Bar */}
        <div className="px-3 py-2 bg-slate-950/60 border-t border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <span className="text-[10px] font-mono text-slate-500 uppercase shrink-0 font-bold">Template Poin:</span>
          {quickTemplates.map((tmpl, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setMessageText(prev => prev ? `${prev} ${tmpl}` : tmpl)}
              className="px-2.5 py-1 bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 text-[11px] rounded-lg border border-slate-700/60 shrink-0 transition-colors cursor-pointer"
            >
              {tmpl}
            </button>
          ))}
        </div>

        {/* Message Input & Composer Form */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 shrink-0 space-y-2">
          
          {/* Active Reply Banner */}
          {replyingTo && (
            <div className="flex items-center justify-between p-2 bg-slate-900 border-l-4 border-amber-500 rounded-lg text-xs">
              <div>
                <span className="font-bold text-amber-400 text-[11px] block">Membalas {replyingTo.senderName}</span>
                <p className="text-slate-300 text-xs line-clamp-1">{replyingTo.text}</p>
              </div>
              <button 
                onClick={() => setReplyingTo(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Attachment Preview Banner */}
          {attachment && (
            <div className="flex items-center justify-between p-2 bg-slate-900 border border-slate-800 rounded-xl text-xs">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-400" />
                <span className="text-white font-medium truncate max-w-xs">{attachment.name}</span>
              </div>
              <button 
                onClick={() => setAttachment(null)}
                className="p-1 text-slate-400 hover:text-rose-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Non-Owner/Admin Restriction Banner for Customer Chat */}
          {isCustomerChat && !isOwnerOrAdmin && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <p className="font-bold">Akses Khusus Respons Pelanggan Web</p>
                <p className="text-[11px] text-slate-400">Hanya Owner dan Admin CS yang berhak membalas/merespon pesan dari public live chat pelanggan.</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            
            {/* Hidden File Input */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept="image/*" 
              className="hidden" 
            />

            <button
              type="button"
              disabled={isCustomerChat && !isOwnerOrAdmin}
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-300 hover:text-amber-400 border border-slate-800 rounded-xl transition-colors cursor-pointer"
              title="Lampirkan Gambar"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <input
              type="text"
              disabled={isCustomerChat && !isOwnerOrAdmin}
              placeholder={
                isCustomerChat && !isOwnerOrAdmin
                  ? 'Respons pelanggan khusus untuk Owner & Admin...'
                  : `Tulis pesan di ${currentSysChannel ? `#${currentSysChannel.title}` : 'saluran ini'}...`
              }
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-800 focus:border-amber-500 disabled:opacity-50 disabled:bg-slate-950 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={(isCustomerChat && !isOwnerOrAdmin) || (!messageText.trim() && !attachment)}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:hover:bg-amber-500 text-slate-950 font-bold rounded-xl shadow-md flex items-center gap-2 text-xs transition-colors cursor-pointer shrink-0"
            >
              <span>Kirim</span>
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>

      </div>

      {/* Image Zoom Modal */}
      {zoomImage && (
        <div 
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
        >
          <div className="relative max-w-4xl w-full max-h-[90vh]">
            <img src={zoomImage} alt="Zoom Preview" className="max-h-[85vh] w-auto mx-auto object-contain rounded-2xl shadow-2xl" />
            <button 
              onClick={() => setZoomImage(null)}
              className="absolute top-2 right-2 p-2 bg-slate-900/80 text-white rounded-full hover:bg-rose-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
