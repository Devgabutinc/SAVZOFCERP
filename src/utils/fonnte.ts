export interface FonnteSettings {
  token: string;
  autoSendClientProgress: boolean; // Auto WA to client on Kanban move
  autoSendVendorSPK: boolean;
  autoVendorDailyReminder: boolean; // Global master switch for daily vendor H-1 reminders
  vendorAutoNotifyMap?: Record<string, boolean>; // vendorId -> boolean toggle
}

const DEFAULT_SETTINGS: FonnteSettings = {
  token: '',
  autoSendClientProgress: true,
  autoSendVendorSPK: true,
  autoVendorDailyReminder: true,
  vendorAutoNotifyMap: {}
};

export const getFonnteSettings = (): FonnteSettings => {
  try {
    const saved = localStorage.getItem('savz_fonnte_settings');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Error reading Fonnte settings:', e);
  }
  return DEFAULT_SETTINGS;
};

export const saveFonnteSettings = (settings: FonnteSettings): void => {
  try {
    localStorage.setItem('savz_fonnte_settings', JSON.stringify(settings));
  } catch (e) {
    console.error('Error saving Fonnte settings:', e);
  }
};

/**
  * Cleans phone number to format acceptable by Fonnte & WhatsApp (e.g. 08123... or 628123...)
  */
export const cleanPhoneNumber = (phone: string): string => {
  if (!phone) return '';
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('62')) {
    cleaned = '0' + cleaned.slice(2);
  }
  return cleaned;
};

/**
  * Converts phone number to international 62 format for wa.me links
  */
export const formatPhoneForWAMe = (phone: string): string => {
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  }
  return cleaned;
};

/**
  * Opens direct WhatsApp link in browser as fallback
  */
export const openWhatsAppFallback = (phone: string, message: string): void => {
  const formattedPhone = formatPhoneForWAMe(phone);
  const encodedMsg = encodeURIComponent(message);
  const waUrl = `https://wa.me/${formattedPhone}?text=${encodedMsg}`;
  window.open(waUrl, '_blank');
};

/**
  * Send WhatsApp message via Fonnte Gateway API (https://api.fonnte.com/send)
  */
export const sendFonnteWA = async ({
  target,
  message,
  url,
  filename
}: {
  target: string;
  message: string;
  url?: string;
  filename?: string;
}): Promise<{ success: boolean; message: string; data?: any }> => {
  const settings = getFonnteSettings();
  const token = settings.token?.trim();

  if (!token) {
    return {
      success: false,
      message: 'Token API Fonnte belum dikonfigurasi. Silakan masukkan Token Fonnte di Pengaturan WA.'
    };
  }

  const cleanTarget = cleanPhoneNumber(target);
  if (!cleanTarget) {
    return {
      success: false,
      message: 'Nomor telepon tujuan tidak valid.'
    };
  }

  try {
    const formData = new FormData();
    formData.append('target', cleanTarget);
    formData.append('message', message);
    if (url) formData.append('url', url);
    if (filename) formData.append('filename', filename);

    const response = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: token
      },
      body: formData
    });

    const result = await response.json();

    if (result.status === true || result.status === 'true' || result.detail === 'success') {
      return {
        success: true,
        message: 'Pesan WhatsApp berhasil terkirim via Fonnte!',
        data: result
      };
    } else {
      return {
        success: false,
        message: result.reason || result.message || 'Gagal mengirim WhatsApp via Fonnte.',
        data: result
      };
    }
  } catch (error: any) {
    console.error('Fonnte API fetch error:', error);
    return {
      success: false,
      message: 'Gagal terhubung ke API Fonnte. Periksa koneksi internet / token Fonnte Anda.'
    };
  }
};

export interface ClientProgressWAParams {
  projectName: string;
  customerName: string;
  customerPhone: string;
  deadline?: string;
  projectNo?: string;
  quotationNo?: string;
  trackingUrl?: string;
}

/**
 * Formats client progress WhatsApp message exactly according to SAVZ.OFC standard
 */
export const formatClientProgressWAMessage = (
  project: ClientProgressWAParams,
  stageName: string,
  customNotes?: string
): string => {
  const code = project.projectNo || project.quotationNo;
  const projectCode = code ? `${project.projectName} - #${code}` : project.projectName;
  const catatan = customNotes?.trim() || 'Masuk Antrian Produksi';
  const trackingText = project.trackingUrl 
    ? `\n\nPantau progres produksi di sini :\n${project.trackingUrl}` 
    : '';

  return `UPDATE PROGRESS PESANAN - SAVZ.OFC
-------------------------------------------
Halo Kak ${project.customerName || 'Pelanggan'} 👋

Kami ingin menginformasikan update terbaru untuk produksi pesanan Anda:

📌 Project: ${projectCode}
📊 Status Saat Ini: ${stageName}
📅 Target Selesai: ${project.deadline || 'Sesuai Jadwal'}
📝 Catatan: ${catatan}

Tim produksi kami sedang mengerjakan pesanan Anda dengan presisi tinggi & standar kualitas terbaik.
${trackingText}

Terima kasih telah mempercayakan produksi Anda di SAVZ.OFC! 🙏`;
};

/**
  * Helper to format and send progress updates to client
  */
export const sendClientProgressWA = async (
  project: ClientProgressWAParams,
  stageName: string,
  customNotes?: string,
  allowFallback: boolean = false
): Promise<{ success: boolean; message: string }> => {
  const message = formatClientProgressWAMessage(project, stageName, customNotes);

  const res = await sendFonnteWA({
    target: project.customerPhone,
    message
  });

  if (!res.success && allowFallback && project.customerPhone) {
    // Only open direct WA link if user explicitly requested fallback (e.g. clicking manual send button)
    openWhatsAppFallback(project.customerPhone, message);
  }

  return res;
};

/**
  * Helper to format and send SPK document to Vendor
  */
export const sendVendorSPKWA = async (
  spk: {
    spkNo: string;
    projectName: string;
    vendorName: string;
    vendorType?: string;
    deadline: string;
    notes?: string;
    pdfUrl?: string;
  },
  vendorPhone: string,
  allowFallback: boolean = false
): Promise<{ success: boolean; message: string }> => {
  const shareLink = spk.pdfUrl || `${window.location.origin}${window.location.pathname}?spk=${encodeURIComponent(spk.spkNo)}`;

  const message = 
`*SURAT PERINTAH KERJA (SPK) - SAVZ.OFC*
-------------------------------------------
Halo Vendor *${spk.vendorName}* (${spk.vendorType || 'Produksi'}) 👋

Berikut diterbitkan Surat Perintah Kerja (SPK) resmi dari SAVZ.OFC:

📋 *No. SPK:* ${spk.spkNo}
📦 *Project:* ${spk.projectName}
⏰ *Target Deadline:* ${spk.deadline}
📝 *Instruksi Work Order:* ${spk.notes || 'Kerjakan presisi sesuai toleransi standar SAVZ.OFC'}

📄 *Lihat / Download SPK:*
${shareLink}

Mohon segera diproses dan dikerjakan sesuai spesifikasi. Terima kasih!`;

  const res = await sendFonnteWA({
    target: vendorPhone,
    message,
    url: spk.pdfUrl,
    filename: `SPK_${spk.spkNo.replace(/[^a-zA-Z0-9_-]/g, '-')}.pdf`
  });

  if (!res.success && allowFallback && vendorPhone) {
    openWhatsAppFallback(vendorPhone, message);
  }

  return res;
};

/**
 * Format Vendor Daily Schedule & H-1 Deadline Reminder Message
 */
export const formatVendorH1ReminderWAMessage = (
  vendorName: string,
  vendorType: string,
  activeSpks: Array<{
    spkNo: string;
    projectName: string;
    deadline: string;
    status: string;
    daysRemaining?: number;
    notes?: string;
  }>
): string => {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  if (!activeSpks || activeSpks.length === 0) {
    return `*DAILY SCHEDULE & DEADLINE REMINDER - SAVZ.OFC*
-------------------------------------------
Halo Vendor *${vendorName}* (${vendorType}) 👋
Tanggal: ${dateStr}

Saat ini tidak ada SPK aktif / antrian pekerjaan berjalan untuk divisi Anda.

Terima kasih atas kerja samanya! 🙏`;
  }

  const spkListText = activeSpks.map((spk, idx) => {
    let tag = '';
    if (spk.daysRemaining !== undefined) {
      if (spk.daysRemaining < 0) tag = ' ⚠️ *OVERDUE / TERLAMBAT*';
      else if (spk.daysRemaining === 0) tag = ' 🚨 *DEADLINE HARI INI!*';
      else if (spk.daysRemaining === 1) tag = ' ⏳ *DEADLINE BESOK (H-1)*';
      else tag = ` (${spk.daysRemaining} hari lagi)`;
    }

    return `${idx + 1}. *${spk.projectName}* [${spk.spkNo}]
   • Deadline: ${spk.deadline}${tag}
   • Status: ${spk.status}
   • Catatan: ${spk.notes || '-'}`;
  }).join('\n\n');

  return `*DAILY SCHEDULE & H-1 DEADLINE REMINDER - SAVZ.OFC*
-------------------------------------------
Halo Vendor *${vendorName}* (${vendorType}) 👋
Hari/Tgl: ${dateStr}

Berikut adalah ringkasan matriks jadwal & deadline SPK pekerjaan Anda yang sedang berjalan:

${spkListText}

-------------------------------------------
⚡ Mohon dapat dipastikan proses pengerjaan berjalan tepat waktu & sesuai standar QC SAVZ.OFC.
Jika ada kendala bahan / teknis, mohon segera hubungi Admin Produksi.

Terima kasih atas dedikasi dan kerja samanya! 🙏`;
};

/**
 * Send Vendor Daily Schedule / H-1 Deadline WA
 */
export const sendVendorScheduleReminderWA = async (
  vendorName: string,
  vendorType: string,
  vendorPhone: string,
  activeSpks: Array<{
    spkNo: string;
    projectName: string;
    deadline: string;
    status: string;
    daysRemaining?: number;
    notes?: string;
  }>,
  allowFallback: boolean = false
): Promise<{ success: boolean; message: string }> => {
  const message = formatVendorH1ReminderWAMessage(vendorName, vendorType, activeSpks);

  const res = await sendFonnteWA({
    target: vendorPhone,
    message
  });

  if (!res.success && allowFallback && vendorPhone) {
    openWhatsAppFallback(vendorPhone, message);
  }

  return res;
};

