import React, { useState, useRef, useEffect } from 'react';
import { 
  ShieldCheck, 
  Search, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  MessageSquare, 
  ArrowRight, 
  Phone, 
  Mail, 
  MapPin, 
  ExternalLink, 
  Briefcase, 
  Award, 
  Boxes, 
  Layers, 
  Send, 
  ChevronDown, 
  Calculator, 
  Star, 
  Scissors, 
  Shirt, 
  Building2, 
  Lock,
  ChevronRight,
  Truck,
  Check,
  MessageCircleCode,
  X,
  User,
  Bot
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { CompanyProfile } from '../types';

interface CompanyLandingPageProps {
  onOpenERP?: () => void;
  onNavigateToTracking?: () => void;
}

export const CompanyLandingPage: React.FC<CompanyLandingPageProps> = ({ 
  onOpenERP,
  onNavigateToTracking 
}) => {
  const { companyProfile, projects, chatMessages, addChatMessage, customerSessions, saveCustomerSession } = useERP();

  // Floating Live Chat Drawer State
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [visitorName, setVisitorName] = useState<string>(() => localStorage.getItem('savz_guest_name') || '');
  const [visitorPhone, setVisitorPhone] = useState<string>(() => localStorage.getItem('savz_guest_phone') || '');
  const [chatText, setChatText] = useState<string>('');
  const [isIdentified, setIsIdentified] = useState<boolean>(() => !!localStorage.getItem('savz_guest_name'));
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Unique visitor guest session ID stored in localStorage
  const [guestSessionId, setGuestSessionId] = useState<string>(() => {
    let saved = localStorage.getItem('savz_guest_session_id');
    if (!saved) {
      saved = `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      localStorage.setItem('savz_guest_session_id', saved);
    }
    return saved;
  });

  const currentChannelId = `customer-${guestSessionId}`;

  // Find active customer session doc if present
  const currentSessionDoc = customerSessions?.find(s => s.id === currentChannelId);
  const isSessionClosed = currentSessionDoc?.status === 'CLOSED';

  // Live Tracking Search State on Landing Page
  const [trackingQuery, setTrackingQuery] = useState<string>('');
  const [trackedProject, setTrackedProject] = useState<any | null>(null);
  const [trackingSearched, setTrackingSearched] = useState<boolean>(false);

  // Estimator Calculator State
  const [estProduct, setEstProduct] = useState<string>('Kemeja Drill / PDH');
  const [estMaterial, setEstMaterial] = useState<string>('American Drill Grade A');
  const [estDecoration, setEstDecoration] = useState<string>('Bordir Komputer 2 Titik');
  const [estQty, setEstQty] = useState<number>(50);

  // Portfolio Category Filter
  const [portfolioCategory, setPortfolioCategory] = useState<string>('ALL');

  // FAQ Active Accordion
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Filter messages specifically for THIS guest's channel
  const consultationMessages = chatMessages
    .filter(m => m.channelId === currentChannelId)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  // Auto scroll live chat bottom
  useEffect(() => {
    if (isChatOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isChatOpen, consultationMessages.length]);

  // Handle Save Visitor Info
  const handleStartConsultation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim()) return;
    localStorage.setItem('savz_guest_name', visitorName.trim());
    if (visitorPhone.trim()) localStorage.setItem('savz_guest_phone', visitorPhone.trim());
    setIsIdentified(true);
  };

  // Handle Visitor Send Live Chat Message
  const handleSendVisitorMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatText.trim()) return;

    const textToSend = chatText.trim();
    setChatText('');

    const sName = visitorName.trim() ? `${visitorName.trim()} (Pengunjung Web)` : 'Pengunjung Web (Guest)';

    // Save message to unique customer channel
    await addChatMessage({
      channelId: currentChannelId,
      senderId: `guest-${guestSessionId}`,
      senderName: sName,
      senderRole: 'Customer',
      text: textToSend
    });

    // Save or update Customer Chat Session doc in Firestore
    await saveCustomerSession({
      id: currentChannelId,
      customerName: visitorName.trim() || 'Pengunjung Web',
      customerPhone: visitorPhone.trim() || undefined,
      status: 'OPEN',
      createdAt: currentSessionDoc?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastMessageText: textToSend
    });
  };

  // Start new fresh chat session
  const handleStartNewSession = () => {
    const newSession = `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    localStorage.setItem('savz_guest_session_id', newSession);
    setGuestSessionId(newSession);
  };

  // Preset Message Helper
  const handleSelectPreset = async (presetText: string) => {
    setChatText(presetText);
  };

  // Handle Quick Tracking Search
  const handleSearchTracking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingQuery.trim()) return;

    const q = trackingQuery.toLowerCase().trim();
    const found = projects.find(p => 
      p.salesOrderNo?.toLowerCase().includes(q) ||
      p.quotationNo?.toLowerCase().includes(q) ||
      p.projectNo?.toLowerCase().includes(q) ||
      p.projectName.toLowerCase().includes(q) ||
      p.customerPhone.includes(q)
    );

    setTrackedProject(found || null);
    setTrackingSearched(true);
  };

  // Estimator Price Calculation Logic
  const getEstimatedUnitPrice = () => {
    let base = 75000;
    if (estProduct.includes('Wearpack')) base = 125000;
    else if (estProduct.includes('Jaket')) base = 145000;
    else if (estProduct.includes('Kaos')) base = 45000;
    else if (estProduct.includes('Polo')) base = 65000;

    if (estMaterial.includes('Taipan') || estMaterial.includes('Fleece')) base += 15000;
    if (estDecoration.includes('Kompleks') || estDecoration.includes('Full Print')) base += 15000;

    // Quantity Tier Discount
    if (estQty >= 100) base *= 0.88;
    else if (estQty >= 50) base *= 0.92;
    else if (estQty >= 24) base *= 0.96;

    return Math.round(base);
  };

  const estimatedUnitPrice = getEstimatedUnitPrice();
  const estimatedTotalPrice = estimatedUnitPrice * estQty;

  // Portfolio items data
  const portfolioItems = [
    {
      title: 'Wearpack Field Operator Safety',
      client: 'PT Astra Heavy Equipment',
      category: 'WEARPACK',
      specs: 'American Drill • Reflektif 3M • Bordir Komputer',
      image: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=800&q=80'
    },
    {
      title: 'Kemeja PDH Corporate Official',
      client: 'BUMN Telekomunikasi Indonesia',
      category: 'KEMEJA',
      specs: 'Japan Drill • Lapisan Furing Tembus • Kancing Grafir',
      image: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80'
    },
    {
      title: 'Jaket Varsity Fleece Premium',
      client: 'Universitas Indonesia Student Executive',
      category: 'JAKET',
      specs: 'Cotton Fleece 330gsm • Synthetic Leather Sleeve • Chenille Embroidery',
      image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80'
    },
    {
      title: 'Kaos Event Sablon DTF High Density',
      client: 'Bandung Music Festival 2026',
      category: 'KAOS',
      specs: 'Cotton Combed 24s • DTF Plastisol HD • Rib Cotton',
      image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80'
    },
    {
      title: 'Polo Shirt Kerah Pique Premium',
      client: 'Toyota Auto2000 Club',
      category: 'POLO',
      specs: 'Cotton Pique CVC 24s • Bordir Komputer HD • Rib Custom Slit',
      image: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80'
    },
    {
      title: 'Jaket Bomber Waterproof Flight',
      client: 'Aviation Flight Academy',
      category: 'JAKET',
      specs: 'Micro Taslan Waterproof • Furing Dakron Orange • Velcro Badge',
      image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80'
    }
  ];

  const filteredPortfolio = portfolioCategory === 'ALL' 
    ? portfolioItems 
    : portfolioItems.filter(p => p.category === portfolioCategory);

  // FAQs List
  const faqs = [
    {
      q: 'Berapa Minimum Order Quantity (MOQ) di SAVZ.OFC?',
      a: 'Minimum order untuk produksi custom kemeja, kaos, polo, dan jaket di SAVZ.OFC adalah 24 pcs (2 lusin). Untuk pemesanan jumlah besar (100–1.000+ pcs), kami memberikan harga khusus tier grosir.'
    },
    {
      q: 'Bagaimana cara melacak progress pesanan saya secara real-time?',
      a: 'Setiap pesanan di SAVZ.OFC terintegrasi langsung dengan System ERP kami. Anda dapat mengetikkan Nomor Sales Order (SO) atau nomor WhatsApp Anda di kolom "Lacak Order" untuk melihat status pengerjaan dari tahap potong, jahit, sablon/bordir hingga QC.'
    },
    {
      q: 'Apakah bisa dibuatkan sampel / sample baju sebelum produksi masal?',
      a: 'Ya! Untuk pemesanan di atas 50 pcs, kami menyediakan layanan approval sampel fisik atau approval mock-up digital 3D presisi sebelum seluruh pesanan diproduksi masal.'
    },
    {
      q: 'Berapa lama estimasi pengerjaan pesanan di workshop SAVZ.OFC?',
      a: 'Waktu produksi standar adalah 10 - 14 hari kerja setelah approval DP & desain. Kami juga menyediakan layanan Kilat Express untuk deadline singkat / event mendesak.'
    },
    {
      q: 'Apakah SAVZ.OFC melayani pengiriman ke luar kota / luar pulau?',
      a: 'Tentu saja! Kami bekerja sama dengan ekspedisi cargo terpercaya (J&T Cargo, Indah Cargo, Dakota, Wahana, Lion Parcel, & JNE) untuk pengiriman aman ke seluruh wilayah Indonesia.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-amber-500 selection:text-slate-950">
      
      {/* 1. TOP NAVBAR HEADER */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center font-black text-slate-950 text-xl shadow-lg shadow-amber-500/20">
              S
            </div>
            <div>
              <span className="text-lg font-black text-white tracking-wider block">
                {companyProfile?.companyName || 'SAVZ.OFC'}
              </span>
              <span className="text-[10px] text-amber-400 font-mono block">
                {companyProfile?.tagline || 'Studio Konveksi & Garment Modern'}
              </span>
            </div>
          </div>

          {/* Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#about" className="hover:text-amber-400 transition-colors">Tentang Kami</a>
            <a href="#services" className="hover:text-amber-400 transition-colors">Layanan & Produk</a>
            <a href="#tracking" className="hover:text-amber-400 transition-colors">Lacak Order ERP</a>
            <a href="#estimator" className="hover:text-amber-400 transition-colors">Kalkulator Estimasi</a>
            <a href="#portfolio" className="hover:text-amber-400 transition-colors">Portfolio</a>
            <a href="#faq" className="hover:text-amber-400 transition-colors">FAQ</a>
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            <a 
              href={`https://wa.me/${companyProfile?.phone?.replace(/\D/g, '') || '628123456789'}`}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              <Phone className="w-4 h-4 text-emerald-400" />
              <span>WhatsApp</span>
            </a>

            {onOpenERP && (
              <button
                type="button"
                onClick={onOpenERP}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 flex items-center gap-2 transition-all cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Portal System ERP</span>
              </button>
            )}
          </div>

        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-800/80 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
        
        {/* Subtle Ambient Background Grids */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          
          {/* Top Eyebrow Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-400 text-xs font-bold uppercase tracking-widest shadow-inner">
            <Sparkles className="w-4 h-4" />
            <span>Official Company Profile • SAVZ.OFC Applet</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight max-w-4xl mx-auto">
            Vendor Apparel Custom & Konveksi Modern Terintegrasi <span className="text-amber-400">Real-Time ERP</span>
          </h1>

          {/* Subheadline */}
          <p className="text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Produsen spesialis Kemeja PDH/PDL, Wearpack Safety, Kaos Sablon Plastisol & DTF, Jaket Bomber, serta Merchandise dengan <strong className="text-amber-400">Transparansi Progress 100%</strong> langsung dari workshop kami.
          </p>

          {/* Hero CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <a
              href={`https://wa.me/${companyProfile?.phone?.replace(/\D/g, '') || '628123456789'}?text=Halo%20SAVZ.OFC,%20saya%20ingin%20konsultasi%20pemesanan%20apparel%20custom`}
              target="_blank"
              rel="noreferrer"
              className="px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm rounded-2xl shadow-xl shadow-amber-500/20 flex items-center gap-2 transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Minta Penawaran & Konsultasi Gratis</span>
            </a>

            <a
              href="#tracking"
              className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs sm:text-sm rounded-2xl shadow-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 text-amber-400" />
              <span>Lacak Status Order Saya</span>
            </a>
          </div>

          {/* High-Impact Stat Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-10">
            <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800/80 text-center space-y-1">
              <span className="text-2xl sm:text-3xl font-black text-amber-400">50.000+</span>
              <span className="text-[11px] text-slate-400 block font-semibold">Pcs Pakaian Terproduksi</span>
            </div>

            <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800/80 text-center space-y-1">
              <span className="text-2xl sm:text-3xl font-black text-emerald-400">99.8%</span>
              <span className="text-[11px] text-slate-400 block font-semibold">On-Time QC & Delivery</span>
            </div>

            <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800/80 text-center space-y-1">
              <span className="text-2xl sm:text-3xl font-black text-blue-400">100+</span>
              <span className="text-[11px] text-slate-400 block font-semibold">Corporate & Event Clients</span>
            </div>

            <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800/80 text-center space-y-1">
              <span className="text-2xl sm:text-3xl font-black text-purple-400">3 Lapis</span>
              <span className="text-[11px] text-slate-400 block font-semibold">Strict Quality Control (QC)</span>
            </div>
          </div>

        </div>
      </section>

      {/* 3. LIVE TRACKING QUICK-CHECK BAR */}
      <section id="tracking" className="py-16 bg-slate-900 border-b border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-xs font-bold border border-emerald-500/20">
              <Clock className="w-4 h-4" />
              <span>Integrated Live ERP Tracking</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">Lacak Progress Pesanan Anda</h2>
            <p className="text-xs text-slate-400">
              Masukkan Nomor SO (misal: SO/2026/07/001) atau nomor WhatsApp untuk melihat status workshop real-time.
            </p>
          </div>

          {/* Search Bar Form */}
          <form onSubmit={handleSearchTracking} className="flex gap-2 max-w-xl mx-auto">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Contoh: SO/2026/07/001 atau Nomor WA"
                value={trackingQuery}
                onChange={(e) => setTrackingQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-2xl pl-11 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none shadow-inner"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-2xl shadow-lg shadow-amber-500/10 transition-colors cursor-pointer shrink-0"
            >
              Cek Status
            </button>
          </form>

          {/* Search Result Display */}
          {trackingSearched && (
            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-4 animate-in fade-in duration-200">
              {trackedProject ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-amber-400 uppercase">
                        {trackedProject.salesOrderNo || trackedProject.quotationNo}
                      </span>
                      <h3 className="text-base font-bold text-white">{trackedProject.projectName}</h3>
                      <p className="text-xs text-slate-400">Customer: {trackedProject.customerName}</p>
                    </div>
                    <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-xl">
                      Tahap: {trackedProject.kanbanStageId || trackedProject.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Status Order</span>
                      <strong className="text-white font-bold">{trackedProject.status}</strong>
                    </div>
                    <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Target Deadline</span>
                      <strong className="text-amber-400 font-bold">{trackedProject.deadline || 'Sesuai SPK'}</strong>
                    </div>
                    <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Sales Representative</span>
                      <strong className="text-white font-bold">{trackedProject.salesRep || 'SAVZ Team'}</strong>
                    </div>
                    <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Konfirmasi DP</span>
                      <strong className={trackedProject.paidDP > 0 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                        {trackedProject.paidDP > 0 ? 'Lunas / Terverifikasi' : 'Menunggu DP'}
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 space-y-2">
                  <p className="text-xs text-rose-400 font-bold">⚠️ Nomor Order atau WhatsApp tidak ditemukan.</p>
                  <p className="text-xs text-slate-400">
                    Mohon periksa kembali ejaan SO (misal: SO/2026/07/001) atau hubungi admin WhatsApp SAVZ.OFC untuk bantuan langsung.
                  </p>
                </div>
              )}
            </div>
          )}

        </div>
      </section>

      {/* 4. ABOUT SAVZ & CORE PILLARS */}
      <section id="about" className="py-20 bg-slate-950 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              Mengapa Memilih SAVZ.OFC?
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              Standar Kualitas Garment & Transparansi Workshop Total
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Kami menggabungkan keahlian penjahit berpengalaman dengan sistem ERP digital terkini demi memberikan hasil pakaian yang presisi, tahan lama, dan bergaransi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4 hover:border-amber-500/40 transition-colors">
              <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center text-amber-400">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">1. Transparansi Live ERP</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Klien dapat memantau pengerjaan secara real-time dari pemotongan pola, proses jahit, sablon/bordir hingga pengemasan akhir tanpa perlu menebak-nebak.
              </p>
            </div>

            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4 hover:border-amber-500/40 transition-colors">
              <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">2. Bahan Baku Grade-A</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Menggunakan bahan baku resmi kain American/Taipan/Japan Drill, Cotton Combed 24s/30s, Fleece Cotton, & Taslan Waterproof berkualitas tinggi.
              </p>
            </div>

            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4 hover:border-amber-500/40 transition-colors">
              <div className="w-12 h-12 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-center text-blue-400">
                <Scissors className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">3. QC Strict 3 Lapis</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Inspeksi kerapihan jahitan, ketelitian posisi bordir komputer, serta uji ketahanan sablon DTF/Plastisol sebelum pengiriman.
              </p>
            </div>

            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4 hover:border-amber-500/40 transition-colors">
              <div className="w-12 h-12 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-center text-purple-400">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">4. Garansi Ketepatan Waktu</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Kami memberikan jaminan garansi keterlambatan pengerjaan demi menjaga jadwal acara atau kebutuhan korporat Anda tetap aman.
              </p>
            </div>

            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4 hover:border-amber-500/40 transition-colors">
              <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center justify-center text-rose-400">
                <Shirt className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">5. Bordir Komputer & Sablon HD</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Mesin bordir komputer 12-head berkecepatan tinggi serta teknologi sablon DTF/Plastisol presisi warna tajam & tahan cuci berulang.
              </p>
            </div>

            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4 hover:border-amber-500/40 transition-colors">
              <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center text-amber-400">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">6. Gratis Mockup 3D & Sampel</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Konsultasi desain, pembuatan visual sampel 3D digital, hingga sampel fisik produk sebelum diproduksi masal.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* 5. SERVICES & PRODUCTS LINE */}
      <section id="services" className="py-20 bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              Layanan & Line Produksi
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              Spesialis Pakaian Custom Berkualitas High-Grade
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 w-fit">
                  <Briefcase className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">Kemeja PDH / PDL & Safety Wearpack</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Kemeja kantor, seragam lapangan, & wearpack reflektif dengan bahan American, Japan, atau Taipan Drill adem & tahan gesekan.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">MOQ: <strong>24 Pcs</strong></span>
                <span className="text-amber-400 font-bold">Mulai Rp 75.000</span>
              </div>
            </div>

            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 w-fit">
                  <Shirt className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">Kaos Sablon DTF / Plastisol Premium</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Kaos event, kaos komunitas, & kaos brand dengan bahan Cotton Combed 24s/30s adem menyerap keringat.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">MOQ: <strong>24 Pcs</strong></span>
                <span className="text-emerald-400 font-bold">Mulai Rp 45.000</span>
              </div>
            </div>

            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 w-fit">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white">Jaket Bomber, Varsity & Hoodie</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Jaket angkatan, varsity fleece, & jaket bomber taslan waterproof dengan furing dakron & bordir komputer presisi.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">MOQ: <strong>24 Pcs</strong></span>
                <span className="text-blue-400 font-bold">Mulai Rp 125.000</span>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* 6. INTERACTIVE COST ESTIMATOR */}
      <section id="estimator" className="py-20 bg-slate-950 border-b border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="text-center space-y-3">
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              Kalkulator Perkiraan Biaya
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              Hitung Estimasi Harga Pesanan Custom Anda
            </h2>
            <p className="text-xs text-slate-400">
              Pilih jenis produk, bahan, hiasan, dan jumlah pcs untuk mendapatkan simulasi perkiraan anggaran instan.
            </p>
          </div>

          <div className="bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 shadow-2xl">
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              
              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block">Jenis Produk</label>
                <select 
                  value={estProduct}
                  onChange={(e) => setEstProduct(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="Kemeja Drill / PDH">Kemeja Drill / PDH / PDL</option>
                  <option value="Wearpack Safety">Wearpack Safety Field Operator</option>
                  <option value="Jaket Bomber / Varsity">Jaket Bomber / Varsity / Hoodie</option>
                  <option value="Kaos Sablon">Kaos Sablon DTF / Plastisol</option>
                  <option value="Polo Shirt">Polo Shirt Kerah Bordir</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block">Jenis Bahan Baku</label>
                <select 
                  value={estMaterial}
                  onChange={(e) => setEstMaterial(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="American Drill Grade A">American Drill Grade A</option>
                  <option value="Taipan Drill Premium">Taipan / Japan Drill Premium</option>
                  <option value="Cotton Combed 24s/30s">Cotton Combed 24s / 30s</option>
                  <option value="Cotton Fleece 330gsm">Cotton Fleece 330gsm</option>
                  <option value="Micro Taslan Waterproof">Micro Taslan Waterproof</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block">Aplikasi Hiasan</label>
                <select 
                  value={estDecoration}
                  onChange={(e) => setEstDecoration(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="Bordir Komputer 2 Titik">Bordir Komputer 2 Titik (Dada & Lengan)</option>
                  <option value="Bordir Komputer Kompleks">Bordir Komputer Kompleks (Dada, Lengan & Punggung)</option>
                  <option value="Sablon DTF Premium">Sablon DTF HD Full Warna</option>
                  <option value="Sablon Plastisol HD">Sablon Plastisol Manual HD</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block">Jumlah Pesanan (Pcs)</label>
                <input 
                  type="number"
                  min={24}
                  step={1}
                  value={estQty}
                  onChange={(e) => setEstQty(Math.max(24, parseInt(e.target.value) || 24))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

            </div>

            {/* Calculated Output Banner */}
            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-mono text-slate-500 uppercase font-bold block">
                  Estimasi Biaya Per Pcs ({estQty} pcs)
                </span>
                <span className="text-2xl sm:text-3xl font-black text-amber-400">
                  Rp {estimatedUnitPrice.toLocaleString('id-ID')} <span className="text-xs text-slate-400 font-normal">/ pcs</span>
                </span>
                <p className="text-[11px] text-slate-400 mt-1">
                  Total Estimasi Anggaran: <strong className="text-white">Rp {estimatedTotalPrice.toLocaleString('id-ID')}</strong>
                </p>
              </div>

              <a
                href={`https://wa.me/${companyProfile?.phone?.replace(/\D/g, '') || '628123456789'}?text=Halo%20SAVZ.OFC,%20saya%20tertarik%20dengan%20estimasi%20pesanan%20${encodeURIComponent(estProduct)}%20sebanyak%20${estQty}%20pcs`}
                target="_blank"
                rel="noreferrer"
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg flex items-center gap-2 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Kirim Ke WhatsApp Sales</span>
              </a>
            </div>

          </div>

        </div>
      </section>

      {/* 7. PORTFOLIO SHOWCASE GALLERY */}
      <section id="portfolio" className="py-20 bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              Galeri Hasil Produksi
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              Portfolio Pengerjaan SAVZ.OFC
            </h2>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {['ALL', 'WEARPACK', 'KEMEJA', 'JAKET', 'KAOS', 'POLO'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setPortfolioCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  portfolioCategory === cat
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Portfolio Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPortfolio.map((item, idx) => (
              <div key={idx} className="bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 group hover:border-amber-500/50 transition-all duration-200">
                <div className="relative h-56 overflow-hidden bg-slate-900">
                  <img 
                    src={item.image} 
                    alt={item.title} 
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" 
                  />
                  <span className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md text-amber-400 text-[10px] font-mono font-bold px-2.5 py-1 rounded-md border border-slate-800">
                    {item.category}
                  </span>
                </div>
                <div className="p-5 space-y-2">
                  <span className="text-[11px] font-mono font-bold text-slate-400 block">{item.client}</span>
                  <h3 className="font-bold text-white text-base group-hover:text-amber-400 transition-colors">{item.title}</h3>
                  <p className="text-xs text-slate-400">{item.specs}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 8. FAQ ACCORDION */}
      <section id="faq" className="py-20 bg-slate-950 border-b border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          <div className="text-center space-y-3">
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              Pertanyaan Umum (FAQ)
            </span>
            <h2 className="text-3xl font-black text-white">Hal yang Sering Ditanyakan</h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden transition-colors">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-white hover:text-amber-400 transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-5 h-5 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-amber-400' : 'text-slate-500'}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs text-slate-400 leading-relaxed border-t border-slate-800/80">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* 9. FOOTER */}
      <footer className="bg-slate-950 pt-16 pb-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            
            <div className="space-y-4 md:col-span-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center font-black text-slate-950 text-lg">
                  S
                </div>
                <span className="text-lg font-black text-white">{companyProfile?.companyName || 'SAVZ.OFC'}</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md">
                Vendor Garment & Apparel Custom Modern Terintegrasi System ERP. Kami siap melayani kebutuhan seragam PDH/PDL, wearpack safety, kaos sablon, & merchandise perusahaan Anda.
              </p>
              <div className="text-xs text-slate-400 space-y-1">
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{companyProfile?.workshopAddress || 'Jl. Raya Garment Workshop No. 88, Bandung'}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{companyProfile?.phone || '08123456789'}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>{companyProfile?.email || 'savz.ofc@gmail.com'}</span>
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">Navigasi</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li><a href="#about" className="hover:text-white">Tentang Kami</a></li>
                <li><a href="#services" className="hover:text-white">Layanan & Produk</a></li>
                <li><a href="#tracking" className="hover:text-white">Live Tracking ERP</a></li>
                <li><a href="#estimator" className="hover:text-white">Estimator Biaya</a></li>
                <li><a href="#portfolio" className="hover:text-white">Galeri Portfolio</a></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">Internal ERP</h4>
              <p className="text-xs text-slate-400">
                Akses khusus staf internal, finance, & partner vendor untuk manajemen pesanan:
              </p>
              {onOpenERP && (
                <button
                  type="button"
                  onClick={onOpenERP}
                  className="w-full px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-400 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Login Portal ERP</span>
                </button>
              )}
            </div>

          </div>

          <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>© 2026 {companyProfile?.companyName || 'SAVZ.OFC'}. All Rights Reserved.</p>
            <p className="font-mono text-[11px]">Powered by Google AI Studio • Antigravity Build</p>
          </div>

        </div>
      </footer>

      {/* 10. FLOATING LIVE CHAT CONSULTATION WIDGET */}
      <div className="fixed bottom-5 right-5 z-[99] flex flex-col items-end">
        
        {/* Expanded Floating Live Chat Window */}
        {isChatOpen && (
          <div className="w-[92vw] sm:w-[380px] h-[520px] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden mb-3 animate-in slide-in-from-bottom-5 duration-200">
            
            {/* Header */}
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 bg-amber-500 rounded-2xl flex items-center justify-center text-slate-950 font-black text-lg shadow-md shadow-amber-500/20">
                    S
                  </div>
                  <span className="w-3 h-3 bg-emerald-500 border-2 border-slate-950 rounded-full absolute -bottom-0.5 -right-0.5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Konsultasi Live Chat SAVZ</h3>
                  <p className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                    Tim CS / Sales Online • Respon Cepat
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsChatOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            {!isIdentified ? (
              /* Visitor Registration Step */
              <div className="flex-1 p-5 flex flex-col justify-between space-y-4 overflow-y-auto">
                <div className="space-y-3">
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-300 text-xs leading-relaxed space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Selamat Datang di SAVZ.OFC!</span>
                    </p>
                    <p className="text-slate-300 text-[11px]">
                      Isi nama dan nomor WhatsApp Anda untuk mulai diskusi langsung dengan tim spesialis konveksi kami.
                    </p>
                  </div>

                  <form onSubmit={handleStartConsultation} className="space-y-3 pt-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Nama Lengkap / Instansi</label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: Budi (PT Astra) / Sdr. Rian"
                        value={visitorName}
                        onChange={(e) => setVisitorName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">Nomor WhatsApp / HP</label>
                      <input
                        type="text"
                        placeholder="Contoh: 08123456789"
                        value={visitorPhone}
                        onChange={(e) => setVisitorPhone(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 font-mono"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
                    >
                      <span>Mulai Chat Konsultasi</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                <div className="pt-3 border-t border-slate-800/80 text-center text-[10px] text-slate-500">
                  Konsultasi bersifat gratis & tanpa komitmen order.
                </div>
              </div>
            ) : (
              /* Active Chat Feed Step */
              <div className="flex-1 flex flex-col min-h-0 bg-slate-900">
                
                {/* Chat Messages Feed */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  
                  {/* Greeting Box */}
                  <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl text-xs space-y-2">
                    <div className="flex items-center gap-2 text-amber-400 font-bold text-[11px]">
                      <Bot className="w-4 h-4" />
                      <span>Halo {visitorName}! Ada yang bisa kami bantu?</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Pilih topik cepat di bawah ini atau tuliskan pertanyaan spesifikasi pesanan Anda:
                    </p>

                    {/* Preset Chips */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {[
                        '👔 Tanya Harga Kemeja PDH',
                        '🥽 Wearpack Safety Custom',
                        '👕 Kaos Sablon DTF vs Plastisol',
                        '🧥 Jaket Bomber & Varsity',
                        '⏱️ Berapa Lama Pengerjaan?'
                      ].map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className="px-2.5 py-1 bg-slate-900 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 text-[10px] rounded-lg border border-slate-800 transition-colors cursor-pointer text-left"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Message History */}
                  {consultationMessages.map((msg, idx) => {
                    const isSelf = (msg.senderName && visitorName && msg.senderName.includes(visitorName)) || msg.senderRole === 'Customer';
                    return (
                      <div key={msg.id ? `cmsg-${msg.id}` : `cmsg-idx-${idx}`} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-1.5 mb-1 px-1">
                          <span className="text-[10px] font-bold text-slate-400">{msg.senderName}</span>
                          <span className="text-[9px] text-slate-600">
                            {new Date(msg.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <div className={`p-3 rounded-2xl max-w-[85%] text-xs leading-relaxed shadow-md ${
                          isSelf 
                            ? 'bg-amber-500 text-slate-950 font-medium rounded-tr-none' 
                            : 'bg-slate-950 text-slate-200 border border-slate-800 rounded-tl-none'
                        }`}>
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        </div>
                      </div>
                    );
                  })}

                  <div ref={chatBottomRef} />
                </div>

                {/* Session Status Banner if Closed */}
                {isSessionClosed && (
                  <div className="p-2.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span className="text-[11px] text-amber-400/90 font-medium">✓ Sesi telah ditutup oleh CS (Selesai)</span>
                    <button
                      type="button"
                      onClick={handleStartNewSession}
                      className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[10px] transition-colors cursor-pointer"
                    >
                      Mulai Konsultasi Baru
                    </button>
                  </div>
                )}

                {/* Direct WhatsApp Option */}
                <div className="px-3 py-1.5 bg-slate-950/80 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Butuh respon instan via WA?</span>
                  <a
                    href={`https://wa.me/${companyProfile?.phone?.replace(/\D/g, '') || '628123456789'}?text=Halo%20SAVZ.OFC,%20saya%20${encodeURIComponent(visitorName)}%20ingin%20konsultasi%20apparel`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-400 font-bold hover:underline flex items-center gap-1"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Lanjut WhatsApp</span>
                  </a>
                </div>

                {/* Chat Composer Form */}
                <form onSubmit={handleSendVisitorMessage} className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
                  <input
                    type="text"
                    placeholder={isSessionClosed ? "Ketik pesan untuk konsultasi kembali..." : "Ketik pesan Anda..."}
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={!chatText.trim()}
                    className="p-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 rounded-xl font-bold transition-colors cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>

              </div>
            )}

          </div>
        )}

        {/* Main Floating Trigger Button */}
        <button
          type="button"
          onClick={() => setIsChatOpen(prev => !prev)}
          className="group px-4 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-full shadow-2xl shadow-amber-500/30 flex items-center gap-2.5 transition-all duration-200 hover:scale-105 cursor-pointer border-2 border-slate-950"
        >
          <div className="relative">
            <MessageCircleCode className="w-5 h-5 text-slate-950" />
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full absolute -top-1 -right-1 border-2 border-slate-950 animate-ping" />
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full absolute -top-1 -right-1 border-2 border-slate-950" />
          </div>
          <span className="font-bold tracking-tight">
            {isChatOpen ? 'Tutup Chat' : 'Live Chat Konsultasi'}
          </span>
        </button>

      </div>

    </div>
  );
};

