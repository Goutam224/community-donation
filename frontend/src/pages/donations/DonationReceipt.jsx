import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Stack,
  CircularProgress,
  Paper,
  IconButton,
  Tooltip,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import DownloadIcon from "@mui/icons-material/Download";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import VerifiedIcon from "@mui/icons-material/Verified";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import ImageIcon from "@mui/icons-material/Image";
import ShareIcon from "@mui/icons-material/Share";
import toast from "react-hot-toast";
import html2canvas from "html2canvas";

import {
  getDonationReceiptApi,
  downloadDonationReceiptPdfApi,
} from "../../services/donationService";
import AppButton from "../../components/common/AppButton";
import StatusBadge from "../../components/common/StatusBadge";
import { colors, radius, shadows } from "../../design-system";
import { useLanguage } from "../../context/LanguageContext";

// Hindi Number to Words Converter (Indian Currency)
function numberToHindiWords(num) {
  if (!num || isNaN(num)) return "शून्य रुपये मात्र";
  const ones = [
    "", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ", "दस",
    "ग्यारह", "बारह", "तेरह", "चौदह", "पंद्रह", "सोलह", "सत्रह", "अठारह", "उन्नीस", "बीस",
    "इक्कीस", "बाईस", "तेईस", "चौबीस", "पचीस", "छब्बीस", "सत्ताईस", "अट्ठाईस", "उनतीस", "तीस",
    "इकतीस", "बत्तीस", "तैंतीस", "चौंतीस", "पैंतीस", "छत्तीस", "सैंतीस", "अड़तीस", "उनतालीस", "चालीस",
    "इकतालीस", "बयालीस", "तैंतालीस", "चौवालीस", "पैंतालीस", "छियालीस", "सैंतालीस", "अड़तालीस", "उनचास", "पचास",
    "इक्यावन", "बावन", "तिरेपन", "चौवन", "पचपन", "छप्पन", "सत्तावन", "अट्ठावन", "उनसठ", "साठ",
    "इकसठ", "बासठ", "तिरेसठ", "चौंसठ", "पैंसठ", "छियासठ", "सरसठ", "अड़सठ", "उनहत्तर", "सत्तर",
    "इकहत्तर", "बहत्तर", "तिहत्तर", "चौहत्तर", "पचहत्तर", "छिहत्तर", "सतहत्तर", "अठहत्तर", "उन्नासी", "अस्सी",
    "इक्यासी", "बयासी", "तिरासी", "चौरासी", "पचासी", "छियासी", "सत्तासी", "अट्ठासी", "नवासी", "नब्बे",
    "इक्यानवे", "बानवे", "तिरानवे", "चौरानवे", "पंचानवे", "छियानवे", "सत्तानवे", "अट्ठानवे", "निन्यानवे"
  ];

  const convertLessThanThousand = (n) => {
    let str = "";
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + " सौ ";
      n %= 100;
    }
    if (n > 0) {
      str += ones[n] + " ";
    }
    return str;
  };

  let n = Math.floor(num);
  let words = "";
  if (n >= 10000000) {
    words += convertLessThanThousand(Math.floor(n / 10000000)) + " करोड़ ";
    n %= 10000000;
  }
  if (n >= 100000) {
    words += ones[Math.floor(n / 100000)] + " लाख ";
    n %= 100000;
  }
  if (n >= 1000) {
    words += ones[Math.floor(n / 1000)] + " हजार ";
    n %= 1000;
  }
  if (n > 0) {
    words += convertLessThanThousand(n);
  }

  words = words.trim();
  return words ? `${words} रुपये मात्र` : "शून्य रुपये मात्र";
}

// English Number to Words
function numberToEnglishWords(num) {
  if (!num || isNaN(num)) return "Zero Rupees Only";
  const a = ["", "One ", "Two ", "Three ", "Four ", "Five ", "Six ", "Seven ", "Eight ", "Nine ", "Ten ", "Eleven ", "Twelve ", "Thirteen ", "Fourteen ", "Fifteen ", "Sixteen ", "Seventeen ", "Eighteen ", "Nineteen "];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const inWords = (n) => {
    let str = "";
    if (n > 9999999) { str += inWords(Math.floor(n / 10000000)) + "Crore "; n %= 10000000; }
    if (n > 99999) { str += inWords(Math.floor(n / 100000)) + "Lakh "; n %= 100000; }
    if (n > 999) { str += inWords(Math.floor(n / 1000)) + "Thousand "; n %= 1000; }
    if (n > 99) { str += inWords(Math.floor(n / 100)) + "Hundred "; n %= 100; }
    if (n > 0) {
      if (str !== "") str += "and ";
      if (n < 20) str += a[n];
      else { str += b[Math.floor(n / 10)]; if (n % 10 > 0) str += " " + a[n % 10]; }
    }
    return str;
  };

  const integerPart = Math.floor(num);
  const words = inWords(integerPart).trim();
  return words ? `${words} Rupees Only` : "Zero Rupees Only";
}

// ══════════════════════════════════════════════════════════════════════
// 1. SACRED GANESH JI VECTOR ARTWORK (Left Hand Side)
// ══════════════════════════════════════════════════════════════════════
function GaneshJiIllustration({ size = 95, color = "#E65100" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: "drop-shadow(0 1px 2px rgba(230,81,0,0.15))" }}
    >
      {/* Outer Sacred Arch Aura */}
      <circle cx="70" cy="70" r="66" stroke={color} strokeWidth="1.8" strokeDasharray="4 2.5" />
      <circle cx="70" cy="70" r="62" stroke={color} strokeWidth="1.2" />

      {/* Halo / Prabhamandal */}
      <circle cx="70" cy="46" r="28" stroke={color} strokeWidth="1" strokeDasharray="2 2" fill={color} fillOpacity="0.04" />
      
      {/* Crown / Mukut */}
      <path d="M54 30 L70 12 L86 30 L80 34 L60 34 Z" stroke={color} strokeWidth="2.2" fill={color} fillOpacity="0.25" />
      <path d="M62 24 L70 16 L78 24" stroke={color} strokeWidth="1.5" />
      <circle cx="70" cy="20" r="2" fill={color} />
      <path d="M52 34 L88 34 L85 38 L55 38 Z" fill={color} />

      {/* Head Contour */}
      <path
        d="M48 44 C48 34 92 34 92 44 C95 56 88 68 76 72 C74 78 78 84 82 86 C88 88 90 82 88 78"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Big Auspicious Ears (Supakarn) */}
      {/* Left Ear */}
      <path
        d="M48 40 C30 38 24 54 36 64 C42 68 48 66 50 60"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill={color}
        fillOpacity="0.08"
      />
      <path d="M34 46 C28 52 32 58 38 60" stroke={color} strokeWidth="1.4" />
      {/* Right Ear */}
      <path
        d="M92 40 C110 38 116 54 104 64 C98 68 92 66 90 60"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill={color}
        fillOpacity="0.08"
      />
      <path d="M106 46 C112 52 108 58 102 60" stroke={color} strokeWidth="1.4" />

      {/* Tilak & Trishul Mark on Forehead */}
      <path d="M67 36 L73 36 L70 46 Z" fill={color} />
      <line x1="62" y1="41" x2="78" y2="41" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <circle cx="70" cy="38" r="1.5" fill="#FFF" />

      {/* Divine Eyes & Eyebrows */}
      <path d="M56 46 Q62 44 65 47" stroke={color} strokeWidth="1.8" fill="none" />
      <ellipse cx="61" cy="48" rx="2.5" ry="1.5" fill={color} />
      <path d="M84 46 Q78 44 75 47" stroke={color} strokeWidth="1.8" fill="none" />
      <ellipse cx="79" cy="48" rx="2.5" ry="1.5" fill={color} />

      {/* Sacred Trunk (Sund) turning left to Modak */}
      <path
        d="M68 54 Q68 76 74 80 Q82 84 86 78 Q88 72 82 68 Q76 66 74 54"
        stroke={color}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Trunk Rings */}
      <line x1="68" y1="62" x2="73" y2="62" stroke={color} strokeWidth="1.4" />
      <line x1="69" y1="68" x2="75" y2="68" stroke={color} strokeWidth="1.4" />
      <line x1="72" y1="74" x2="78" y2="74" stroke={color} strokeWidth="1.4" />

      {/* Tusk (Ekdanta) */}
      <path d="M64 56 L58 58 L63 60 Z" fill={color} />

      {/* Body & Big Belly (Lambodara) */}
      <path
        d="M48 76 C36 82 34 104 48 112 C58 118 82 118 92 112 C106 104 104 82 92 76"
        stroke={color}
        strokeWidth="2.6"
        fill={color}
        fillOpacity="0.08"
      />

      {/* Sacred Thread (Janeu) & Belly Line */}
      <path d="M54 74 Q70 92 84 106" stroke={color} strokeWidth="1.6" strokeDasharray="3 2" />
      <path d="M66 94 Q70 96 74 94" stroke={color} strokeWidth="2" strokeLinecap="round" />

      {/* 4 Hands Iconography */}
      {/* 1. Upper Right Hand holding Parashu (Axe) */}
      <path d="M42 66 L30 56 M28 50 L34 52 L36 44 L28 46 Z" stroke={color} strokeWidth="2" fill={color} fillOpacity="0.3" />
      {/* 2. Upper Left Hand holding Pasha / Lotus */}
      <path d="M98 66 L110 56 M110 56 C114 50 118 52 116 58 C114 62 108 60 110 56 Z" stroke={color} strokeWidth="2" fill={color} fillOpacity="0.3" />
      {/* 3. Lower Right Hand (Abhaya Mudra - Blessing) */}
      <path d="M38 84 C30 84 28 92 34 96 C40 98 44 92 42 86" stroke={color} strokeWidth="2.2" fill={color} fillOpacity="0.25" />
      <circle cx="34" cy="90" r="1.5" fill={color} />
      {/* 4. Lower Left Hand (Holding Bowl of Modaks) */}
      <path d="M102 84 C110 84 112 92 106 96 C100 98 96 92 98 86" stroke={color} strokeWidth="2.2" fill={color} fillOpacity="0.25" />
      <circle cx="94" cy="80" r="3.5" stroke={color} strokeWidth="1.5" fill={color} />
      <circle cx="98" cy="78" r="2.5" fill={color} />

      {/* Lotus / Asana Base */}
      <path
        d="M32 114 C46 122 94 122 108 114 C114 120 102 126 70 126 C38 126 26 120 32 114 Z"
        stroke={color}
        strokeWidth="2"
        fill={color}
        fillOpacity="0.2"
      />
      {/* Divine Mouse (Mooshak) */}
      <ellipse cx="40" cy="122" rx="4" ry="2.5" fill={color} />
      <path d="M36 123 C32 124 30 121 28 122" stroke={color} strokeWidth="1.2" />
    </svg>
  );
}

// ══════════════════════════════════════════════════════════════════════
// 2. SACRED SHERAWALI MATAJI VECTOR ARTWORK (Right Hand Side)
// ══════════════════════════════════════════════════════════════════════
function SherawaliMatajiIllustration({ size = 95, color = "#E65100" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: "drop-shadow(0 1px 2px rgba(230,81,0,0.15))" }}
    >
      {/* Outer Sacred Aura */}
      <circle cx="70" cy="70" r="66" stroke={color} strokeWidth="1.8" strokeDasharray="4 2.5" />
      <circle cx="70" cy="70" r="62" stroke={color} strokeWidth="1.2" />

      {/* Prabhamandal / Sunrays Aura around Mataji */}
      <circle cx="72" cy="40" r="26" stroke={color} strokeWidth="1" strokeDasharray="2 2" fill={color} fillOpacity="0.05" />
      {/* Radiating Aura Rays */}
      <line x1="72" y1="12" x2="72" y2="16" stroke={color} strokeWidth="1.5" />
      <line x1="52" y1="20" x2="55" y2="23" stroke={color} strokeWidth="1.5" />
      <line x1="92" y1="20" x2="89" y2="23" stroke={color} strokeWidth="1.5" />
      <line x1="44" y1="36" x2="48" y2="37" stroke={color} strokeWidth="1.5" />
      <line x1="100" y1="36" x2="96" y2="37" stroke={color} strokeWidth="1.5" />

      {/* Royal Mukut / Crown */}
      <path d="M58 26 L72 10 L86 26 L80 30 L64 30 Z" stroke={color} strokeWidth="2.2" fill={color} fillOpacity="0.3" />
      <circle cx="72" cy="18" r="2.5" fill="#FFF" />
      <path d="M60 28 L84 28" stroke={color} strokeWidth="1.8" />

      {/* Divine Face & Chunari */}
      <path
        d="M60 32 C58 46 86 46 84 32 C92 34 94 48 90 56 C86 62 82 64 72 64 C62 64 58 62 54 56 C50 48 52 34 60 32 Z"
        stroke={color}
        strokeWidth="2"
        fill={color}
        fillOpacity="0.1"
      />

      {/* Bindi & Divine Third Eye */}
      <ellipse cx="72" cy="35" rx="1.8" ry="3" fill={color} />

      {/* Magnificent Eyes & Eyebrows */}
      <path d="M63 40 Q67 37 70 41 Q67 43 63 40 Z" fill={color} />
      <path d="M81 40 Q77 37 74 41 Q77 43 81 40 Z" fill={color} />
      {/* Traditional Nose Ring (Nath) */}
      <circle cx="68" cy="46" r="2.5" stroke={color} strokeWidth="1.2" fill="none" />
      {/* Gentle Smile */}
      <path d="M68 50 Q72 53 76 50" stroke={color} strokeWidth="1.6" strokeLinecap="round" fill="none" />

      {/* ── ARMS & WEAPONS (Ashtabhuja Mataji) ── */}
      {/* 1. Main Central Trishul (Trident) */}
      <path d="M72 18 L72 68 M66 24 Q72 30 78 24 M64 22 L66 26 M80 22 L78 26" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      {/* 2. Sudarshan Chakra (Upper Right) */}
      <circle cx="42" cy="28" r="7" stroke={color} strokeWidth="1.6" strokeDasharray="2 1.5" fill={color} fillOpacity="0.2" />
      <path d="M52 36 L42 28" stroke={color} strokeWidth="1.8" />
      {/* 3. Shankh / Lotus (Upper Left) */}
      <path d="M96 26 C102 24 106 30 102 34 C98 38 94 32 96 26 Z" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.2" />
      <path d="M92 36 L96 26" stroke={color} strokeWidth="1.8" />
      {/* 4. Teer-Kaman / Bow & Arrow */}
      <path d="M38 46 Q32 56 38 66" stroke={color} strokeWidth="2" strokeLinecap="round" fill="none" />
      <line x1="32" y1="56" x2="46" y2="56" stroke={color} strokeWidth="1.8" />
      {/* 5. Gada / Mace */}
      <path d="M104 46 L108 52 L100 58 Z M92 56 L104 50" stroke={color} strokeWidth="1.8" fill={color} fillOpacity="0.2" />
      {/* 6. Front Right Hand: Abhaya Mudra (Blessings) */}
      <path d="M58 56 C52 56 50 62 54 66 C58 68 62 62 60 56" stroke={color} strokeWidth="2" fill={color} fillOpacity="0.25" />
      {/* 7. Sword (Khadga) */}
      <path d="M96 64 L110 60 L108 58 Z" fill={color} />

      {/* ── MAJESTIC TIGER / SHER (The Royal Mount) ── */}
      {/* Tiger Head */}
      <path
        d="M32 78 C26 74 20 80 22 88 C24 94 30 98 38 96 C42 94 44 88 42 82 C40 76 36 78 32 78 Z"
        stroke={color}
        strokeWidth="2.4"
        fill={color}
        fillOpacity="0.2"
      />
      {/* Tiger Roaring Mouth & Fangs */}
      <path d="M22 88 L18 90 L24 93 Z" fill={color} />
      <ellipse cx="28" cy="83" rx="2" ry="1.4" fill={color} />
      <path d="M32 76 Q30 70 26 74" stroke={color} strokeWidth="2" fill="none" />

      {/* Tiger Powerful Body */}
      <path
        d="M38 84 C48 76 78 76 96 82 C108 86 116 94 114 104 C112 112 98 116 84 114 C64 112 48 112 38 100 Z"
        stroke={color}
        strokeWidth="2.6"
        fill={color}
        fillOpacity="0.12"
      />

      {/* Tiger Distinctive Stripes */}
      <path d="M52 82 L48 90 M60 81 L57 91 M72 82 L69 92 M84 84 L82 94 M96 86 L94 96" stroke={color} strokeWidth="2" strokeLinecap="round" />

      {/* Tiger Muscular Legs & Paws */}
      {/* Front Left Leg */}
      <path d="M36 96 L32 118 L40 120 L44 104" stroke={color} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      {/* Front Right Leg */}
      <path d="M46 98 L48 118 L56 120 L54 104" stroke={color} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {/* Hind Legs */}
      <path d="M94 102 L98 120 L106 120 L104 104" stroke={color} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M84 102 L86 116 L92 118" stroke={color} strokeWidth="2" strokeLinecap="round" fill="none" />

      {/* Tiger Proud Curved Tail */}
      <path d="M112 90 Q124 82 122 72 Q120 64 114 68" stroke={color} strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <circle cx="114" cy="68" r="2.5" fill={color} />

      {/* Asana Platform Line */}
      <line x1="24" y1="122" x2="114" y2="122" stroke={color} strokeWidth="1.5" strokeDasharray="3 2" />
    </svg>
  );
}

export default function DonationReceipt({ isPublic = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, isHindi } = useLanguage();

  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [receiptStyle, setReceiptStyle] = useState("traditional"); // 'traditional' or 'modern'
  const receiptRef = useRef(null);

  useEffect(() => {
    loadReceipt();
  }, [id]);

  const loadReceipt = async () => {
    setLoading(true);
    try {
      const response = await getDonationReceiptApi(id);
      const data = response?.data || response;
      setReceipt(data);
    } catch (error) {
      console.error("Failed to load receipt:", error);
      toast.error(isHindi ? "रसीद लोड करने में विफल" : "Failed to load donation receipt");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const generateReceiptCanvas = async () => {
    if (!receiptRef.current) return null;
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    return await html2canvas(receiptRef.current, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: "#FFFDF8",
      logging: false,
      scrollX: 0,
      scrollY: 0,
    });
  };

  const handleDownloadSlipImage = async () => {
    setGeneratingImage(true);
    const toastId = toast.loading(isHindi ? "रसीद की पर्ची तैयार हो रही है..." : "Generating slip image...");
    try {
      const canvas = await generateReceiptCanvas();
      if (!canvas) throw new Error("Could not capture receipt");

      const imgData = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = imgData;
      link.download = `Donation-Receipt-${receipt?.receipt?.number || id}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(isHindi ? "रसीद की पर्ची इमेज डाउनलोड हो गई!" : "Traditional slip image downloaded!", { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error(isHindi ? "इमेज डाउनलोड करने में त्रुटि" : "Failed to generate receipt image", { id: toastId });
    } finally {
      setGeneratingImage(false);
    }
  };

  const handleShareWhatsAppSlip = async () => {
    if (!receipt) return;
    setGeneratingImage(true);
    const toastId = toast.loading(isHindi ? "WhatsApp के लिए रसीद तैयार हो रही है..." : "Preparing receipt image for WhatsApp...");

    const rNo = receipt.receipt?.number || `REC-${id}`;
    const donorMobile = receipt.donor?.mobile ? `91${receipt.donor.mobile.replace(/\D/g, "")}` : "";
    const publicReceiptUrl = `${window.location.origin}/receipt/${id}`;
    const donorName = receipt.donor?.name || "Member";
    const eventName = receipt.event?.name || "JMD Khudel Event";
    const amountVal = paidAmount > 0 ? paidAmount : pledgedAmount;

    try {
      const canvas = await generateReceiptCanvas();
      if (!canvas) throw new Error("Canvas generation failed");

      // Convert canvas to blob & file
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 1.0));
      const file = new File([blob], `Receipt-${rNo}.png`, { type: "image/png" });

      // Always save image to device
      const imgData = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.href = imgData;
      downloadLink.download = `Receipt-${rNo}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();

      // Check if Web Share API with files is supported (Native Mobile Share)
      let canShareFile = false;
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          canShareFile = true;
        }
      } catch (e) {
        canShareFile = false;
      }

      if (canShareFile && navigator.share) {
        toast.dismiss(toastId);
        try {
          await navigator.share({
            files: [file],
            title: `JMD Khudel - Donation Receipt #${rNo}`,
            text: `🚩 JMD Khudel • Donation Receipt #${rNo}\nDonor: ${donorName}\nEvent: ${eventName}\nAmount: ₹${amountVal.toLocaleString("en-IN")}\nDigital Receipt: ${publicReceiptUrl}`,
          });
          toast.success(isHindi ? "रसीद इमेज WhatsApp पर शेयर की गई!" : "Receipt image shared!");
          return;
        } catch (shareErr) {
          if (shareErr.name === "AbortError") {
            return; // user cancelled share modal
          }
          console.warn("navigator.share failed, fallback to direct WhatsApp:", shareErr);
        }
      }

      // Desktop clipboard copy
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        }
      } catch (clipErr) {
        console.warn("Clipboard copy:", clipErr);
      }

      toast.success(
        isHindi
          ? "✅ रसीद इमेज सेव हो गई! WhatsApp में इमेज अटैच करके भेजें।"
          : "✅ Receipt image saved! Opening WhatsApp...",
        { id: toastId, duration: 5000 }
      );

      const msg = encodeURIComponent(
        `🚩 *JMD Khudel - Donation Receipt*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `🧾 *Receipt No:* #${rNo}\n` +
        `👤 *Donor:* ${donorName}\n` +
        `🎪 *Event:* ${eventName}\n` +
        `💰 *Amount:* ₹${amountVal.toLocaleString("en-IN")}\n` +
        `📅 *Date:* ${formattedDateFull}\n` +
        `🔗 *Digital Receipt:* ${publicReceiptUrl}\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `_जय माता दी • आपका सहयोग सादर प्राप्त हुआ।_\n` +
        `*(रसीद पर्ची इमेज फोन में सेव हो चुकी है)*`
      );

      const whatsappUrl = donorMobile
        ? `https://api.whatsapp.com/send?phone=${donorMobile}&text=${msg}`
        : `https://api.whatsapp.com/send?text=${msg}`;

      window.open(whatsappUrl, "_blank");
    } catch (err) {
      console.error("Error generating receipt image:", err);
      toast.error(isHindi ? "रसीद तैयार करने में त्रुटि" : "Failed to prepare receipt image", { id: toastId });
    } finally {
      setGeneratingImage(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const blob = await downloadDonationReceiptPdfApi(id);
      const url = window.URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Receipt-${receipt?.receipt?.number || id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(isHindi ? "पीडीएफ रसीद सफलतापूर्वक डाउनलोड हो गई!" : "Receipt downloaded successfully!");
    } catch (error) {
      console.error("Failed to download PDF:", error);
      toast.error(isHindi ? "पीडीएफ डाउनलोड विफल रहा" : "PDF download failed. Try printing directly.");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyDetails = () => {
    if (!receipt) return;
    const rNo = receipt.receipt?.number || `REC-${id}`;
    const donorName = receipt.donor?.name || "Donor";
    const pAmt = Number(receipt.payment?.pledged_amount ?? receipt.payment?.total_amount ?? receipt.payment?.amount ?? 0);
    const paidAmt = Number(receipt.payment?.paid_amount ?? receipt.payment?.amount ?? 0);
    const remAmt = Number(receipt.payment?.remaining_amount ?? Math.max(0, pAmt - paidAmt));
    const eventName = receipt.event?.name || "Community Cause";

    const text = `Donation Receipt: ${rNo}\nDonor: ${donorName}\nEvent: ${eventName}\nPledged: ₹${pAmt.toLocaleString("en-IN")}\nPaid: ₹${paidAmt.toLocaleString("en-IN")}\nDue: ₹${remAmt.toLocaleString("en-IN")}\nDate: ${receipt.receipt?.date || "Recent"}`;
    navigator.clipboard.writeText(text);
    toast.success(isHindi ? "रसीद विवरण क्लिपबोर्ड में कॉपी हो गया!" : "Receipt details copied to clipboard!");
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 400,
          gap: 2,
        }}
      >
        <CircularProgress color="primary" />
        <Typography variant="body2" color="text.secondary">
          Loading donation receipt...
        </Typography>
      </Box>
    );
  }

  if (!receipt) {
    return (
      <Box sx={{ textAlign: "center", py: 8 }}>
        <Typography variant="h6" fontWeight={700} color="text.secondary">
          Donation Receipt Not Found
        </Typography>
        <AppButton
          variant="gradient"
          size="medium"
          sx={{ mt: 2 }}
          onClick={() => navigate("/donations")}
        >
          Back to Donations
        </AppButton>
      </Box>
    );
  }

  const receiptNo = receipt.receipt?.number || `REC-${id}`;
  const rawDate = receipt.receipt?.date || "";
  let formattedDateSlash = "";
  let formattedDateFull = "";

  if (rawDate) {
    // Robust local date parsing to prevent UTC +5:30 jumping to the next day
    const match = String(rawDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const [_, year, month, day] = match;
      formattedDateSlash = `${day}/${month}/${year.slice(-2)}`;

      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      formattedDateFull = `${parseInt(day, 10)} ${monthNames[parseInt(month, 10) - 1]} ${year}`;
    }
  }

  if (!formattedDateSlash) {
    const d = new Date();
    formattedDateSlash = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear()).slice(-2)}`;
    formattedDateFull = d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  const pledgedAmount = Number(receipt.payment?.pledged_amount ?? receipt.payment?.total_amount ?? receipt.payment?.amount ?? 0);
  const paidAmount = Number(receipt.payment?.paid_amount ?? receipt.payment?.amount ?? 0);
  const remainingAmount = Number(receipt.payment?.remaining_amount ?? Math.max(0, pledgedAmount - paidAmount));
  const isPartial = remainingAmount > 0 && paidAmount > 0;
  const isUnpaid = paidAmount === 0 && pledgedAmount > 0;
  const amount = paidAmount > 0 ? paidAmount : pledgedAmount;

  const hindiWords = numberToHindiWords(amount);
  const englishWords = numberToEnglishWords(amount);

  const orgName = receipt.organization?.name || "सार्वजनिक गणेश उत्सव एवं नवदुर्गा उत्सव समिति, खुडैल";
  const orgSubtitle = receipt.event?.name ? `${receipt.event.name} • ${receipt.organization?.address || "खुडैल"}` : "J.M.D. मित्र मण्डल, खुडैल";

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 860,
        mx: "auto",
        pb: { xs: 4, sm: 6 },
      }}
    >
      {/* ── TOP ACTION BAR (Hidden in print) ── */}
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
          mb: 3,
          "@media print": { display: "none" },
        }}
      >
        {/* Navigation & Style Selector Row */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={1.5}
          sx={{ width: "100%" }}
        >
          {!isPublic ? (
            <AppButton
              variant="secondary"
              size="small"
              startIcon={<ArrowBackIcon />}
              onClick={() => navigate("/donations")}
              sx={{ alignSelf: { xs: "flex-start", sm: "center" } }}
            >
              {isHindi ? "वापस सूची में जाएं" : "Back to Donations"}
            </AppButton>
          ) : <Box />}

          {/* Receipt Style Selector */}
          <ToggleButtonGroup
            value={receiptStyle}
            exclusive
            size="small"
            onChange={(e, val) => val && setReceiptStyle(val)}
            sx={{
              backgroundColor: "background.paper",
              alignSelf: { xs: "stretch", sm: "auto" },
              display: "flex",
              "& .MuiToggleButton-root": {
                flex: { xs: 1, sm: "initial" },
                textTransform: "none",
                fontWeight: 700,
                fontSize: "0.8rem",
                px: { xs: 1.5, sm: 2 },
                py: 0.6,
              },
            }}
          >
            <ToggleButton value="traditional">{isHindi ? "पारंपरिक पर्ची" : "Traditional Slip"}</ToggleButton>
            <ToggleButton value="modern">{isHindi ? "डिजिटल रसीद" : "Digital Receipt"}</ToggleButton>
          </ToggleButtonGroup>
        </Stack>

        {/* Action Buttons: Prominent WhatsApp Button + Grid of Utilities */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.2}
          alignItems={{ xs: "stretch", md: "center" }}
          justifyContent="flex-end"
          sx={{ width: "100%" }}
        >
          {/* 1. PRIMARY WHATSAPP BUTTON (Full width on mobile) */}
          <AppButton
            variant="gradient"
            size="medium"
            startIcon={<WhatsAppIcon sx={{ fontSize: 21, color: "#FFFFFF" }} />}
            loading={generatingImage}
            loadingText={isHindi ? "भेजा जा रहा है..." : "Sending..."}
            onClick={handleShareWhatsAppSlip}
            sx={{
              background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)",
              color: "#FFFFFF",
              fontWeight: 800,
              fontSize: "0.88rem",
              px: { xs: 2.5, md: 3 },
              py: 0.9,
              boxShadow: "0 4px 14px rgba(37, 211, 102, 0.35)",
              "&:hover": {
                background: "linear-gradient(135deg, #20BD5A 0%, #0E7064 100%)",
                boxShadow: "0 6px 18px rgba(37, 211, 102, 0.45)",
              },
            }}
          >
            {isHindi ? "WhatsApp पर रसीद भेजें" : "Send Receipt on WhatsApp"}
          </AppButton>

          {/* 2. SECONDARY ACTION BUTTONS (2-column on mobile, inline on desktop) */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, auto)" },
              gap: 1,
            }}
          >
            {/* Save Image */}
            <AppButton
              variant="outlined"
              size="small"
              startIcon={<ImageIcon sx={{ fontSize: 18 }} />}
              loading={generatingImage}
              onClick={handleDownloadSlipImage}
              sx={{ fontWeight: 700, fontSize: "0.8rem", py: 0.7 }}
            >
              {isHindi ? "इमेज सेव" : "Save Image"}
            </AppButton>

            {/* Download PDF */}
            <AppButton
              variant="outlined"
              size="small"
              startIcon={<DownloadIcon sx={{ fontSize: 18 }} />}
              loading={downloading}
              loadingText={isHindi ? "डाउनलोड..." : "PDF..."}
              onClick={handleDownloadPdf}
              sx={{ fontWeight: 700, fontSize: "0.8rem", py: 0.7 }}
            >
              {isHindi ? "PDF रसीद" : "PDF"}
            </AppButton>

            {/* Print */}
            <AppButton
              variant="outlined"
              size="small"
              startIcon={<PrintIcon sx={{ fontSize: 18 }} />}
              onClick={handlePrint}
              sx={{ fontWeight: 700, fontSize: "0.8rem", py: 0.7 }}
            >
              {isHindi ? "प्रिंट" : "Print"}
            </AppButton>

            {/* Copy Text */}
            <AppButton
              variant="outlined"
              size="small"
              startIcon={<ContentCopyIcon sx={{ fontSize: 17 }} />}
              onClick={handleCopyDetails}
              sx={{ fontWeight: 700, fontSize: "0.8rem", py: 0.7 }}
            >
              {isHindi ? "कॉपी" : "Copy"}
            </AppButton>
          </Box>
        </Stack>
      </Box>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* 1. TRADITIONAL INDIAN FESTIVAL RECEIPT (Matching User's Photo)       */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {receiptStyle === "traditional" && (
        <Paper
          ref={receiptRef}
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 3.5, md: 4 },
            backgroundColor: "#FFFDF8",
            border: "3.5px solid #E65100",
            outline: "1.5px solid #E65100",
            outlineOffset: "-8px",
            borderRadius: "6px",
            boxShadow: "0 10px 30px rgba(230, 81, 0, 0.12)",
            position: "relative",
            overflow: "hidden",
            color: "#1E293B",
            fontFamily: "'Noto Sans Devanagari', 'Hind', 'Segoe UI', serif",
            "@media print": {
              boxShadow: "none",
              border: "3px solid #E65100 !important",
              outline: "1px solid #E65100 !important",
              outlineOffset: "-6px !important",
              p: "20px 24px !important",
              m: 0,
              width: "100%",
              maxWidth: "100%",
              backgroundColor: "#FFFDF8 !important",
              WebkitPrintColorAdjust: "exact",
              printColorAdjust: "exact",
            },
          }}
        >
          {/* Subtle Lord Ganesha Background Watermark */}
          <Box
            sx={{
              position: "absolute",
              top: "52%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              opacity: 0.075,
              pointerEvents: "none",
              zIndex: 0,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              width: { xs: 260, sm: 360, md: 400 },
              height: { xs: 260, sm: 360, md: 400 },
            }}
          >
            <Box
              component="img"
              src="/assets/images/ganesh_ji.png"
              alt="Ganesh Ji Watermark"
              sx={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                filter: "grayscale(1) sepia(1) saturate(5) hue-rotate(-20deg)",
              }}
            />
          </Box>

          <Box sx={{ position: "relative", zIndex: 1 }}>
            {/* Top Sacred Line */}
            <Typography
              align="center"
              sx={{
                color: "#C2410C",
                fontWeight: 900,
                fontSize: { xs: "0.95rem", sm: "1.15rem" },
                letterSpacing: "1px",
                fontFamily: "'Noto Sans Devanagari', serif",
                mb: 1.5,
              }}
            >
              ॥ श्री गणेशाय नमः ॥ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ॥ जय माता दी ॥
            </Typography>

            {/* Header 3-Column: Left (Ganesh Ji) | Titles (Center) | Right (Sherawali Mataji) */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "90px 1fr 90px", sm: "125px 1fr 125px", md: "140px 1fr 140px" },
                alignItems: "center",
                gap: { xs: 1, sm: 2 },
                mb: 2.5,
              }}
            >
              {/* Left Hand Side: Bhagwan Ganesh Ji PNG Image (Enlarged) */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  width: { xs: 88, sm: 120, md: 135 },
                  height: { xs: 96, sm: 130, md: 145 },
                  p: 0.5,
                }}
              >
                <Box
                  component="img"
                  src="/assets/images/ganesh_ji.png"
                  alt="भगवान श्री गणेश जी"
                  sx={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    filter: "contrast(1.15) drop-shadow(0 2px 4px rgba(230,81,0,0.15))",
                  }}
                />
              </Box>

              {/* Center: Organization & Event Title */}
              <Box sx={{ textAlign: "center" }}>
                <Typography
                  sx={{
                    fontWeight: 900,
                    color: "#D84315",
                    fontSize: { xs: "1.25rem", sm: "1.65rem", md: "1.85rem" },
                    lineHeight: 1.22,
                    fontFamily: "'Noto Sans Devanagari', 'Yatra One', serif",
                    letterSpacing: "-0.01em",
                  }}
                >
                  {orgName}
                </Typography>
                <Typography
                  sx={{
                    fontWeight: 800,
                    color: "#C2410C",
                    fontSize: { xs: "1rem", sm: "1.25rem" },
                    mt: 0.5,
                    fontFamily: "'Noto Sans Devanagari', serif",
                  }}
                >
                  {orgSubtitle}
                </Typography>
                <Typography
                  sx={{
                    fontWeight: 900,
                    color: "#D84315",
                    fontSize: { xs: "1.35rem", sm: "1.65rem" },
                    mt: 0.5,
                    letterSpacing: "4px",
                    fontFamily: "'Noto Sans Devanagari', 'Yatra One', serif",
                  }}
                >
                  रसीद
                </Typography>
              </Box>

              {/* Right Hand Side: Sherawali Mataji PNG Image (Enlarged) */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  width: { xs: 88, sm: 120, md: 135 },
                  height: { xs: 96, sm: 130, md: 145 },
                  p: 0.5,
                }}
              >
                <Box
                  component="img"
                  src="/assets/images/sherawali_mataji.png"
                  alt="शेरावाली माताजी"
                  sx={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    filter: "contrast(1.1) drop-shadow(0 2px 4px rgba(230,81,0,0.15))",
                  }}
                />
              </Box>
            </Box>

            {/* Receipt Number & Date Row */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mt: 1,
                mb: 2.5,
                fontSize: { xs: "0.95rem", sm: "1.1rem" },
                fontWeight: 700,
                color: "#9A3412",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
                <span>क्र.</span>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: "'Kalam', 'Caveat', 'Patrick Hand', cursive, serif",
                    fontWeight: 800,
                    fontSize: "1.35rem",
                    color: "#1E3A8A",
                    letterSpacing: "0.5px",
                  }}
                >
                  {receiptNo}
                </Typography>
              </Box>

              <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
                <span>दिनांक</span>
                <Typography
                  component="span"
                  sx={{
                    fontFamily: "'Kalam', 'Caveat', 'Patrick Hand', cursive, serif",
                    fontWeight: 800,
                    fontSize: "1.35rem",
                    color: "#1E3A8A",
                    borderBottom: "1.5px solid #C2410C",
                    px: 1,
                  }}
                >
                  {formattedDateSlash}
                </Typography>
              </Box>
            </Box>

            {/* Dotted Form Fields (Matching Traditional Physical Slip) */}
            <Stack spacing={2.2} sx={{ my: 2 }}>
              {/* Row 1: श्रीमान (Donor Name) */}
              <Box sx={{ display: "flex", alignItems: "flex-end", width: "100%" }}>
                <Typography
                  sx={{
                    fontWeight: 800,
                    color: "#C2410C",
                    fontSize: { xs: "1rem", sm: "1.15rem" },
                    minWidth: { xs: 65, sm: 80 },
                  }}
                >
                  श्रीमान
                </Typography>
                <Box
                  sx={{
                    flex: 1,
                    borderBottom: "2px dotted #C2410C",
                    pb: 0.25,
                    px: 1.5,
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: "'Kalam', 'Caveat', 'Patrick Hand', cursive, serif",
                      fontWeight: 800,
                      fontSize: { xs: "1.3rem", sm: "1.5rem" },
                      color: "#1E3A8A",
                      lineHeight: 1.1,
                    }}
                  >
                    {receipt.donor?.name || "—"} {receipt.donor?.mobile ? `(मो. ${receipt.donor.mobile})` : ""}
                  </Typography>
                </Box>
              </Box>

              {/* Row 2: पता (Address) */}
              <Box sx={{ display: "flex", alignItems: "flex-end", width: "100%" }}>
                <Typography
                  sx={{
                    fontWeight: 800,
                    color: "#C2410C",
                    fontSize: { xs: "1rem", sm: "1.15rem" },
                    minWidth: { xs: 65, sm: 80 },
                  }}
                >
                  पता
                </Typography>
                <Box
                  sx={{
                    flex: 1,
                    borderBottom: "2px dotted #C2410C",
                    pb: 0.25,
                    px: 1.5,
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: "'Kalam', 'Caveat', 'Patrick Hand', cursive, serif",
                      fontWeight: 800,
                      fontSize: { xs: "1.2rem", sm: "1.35rem" },
                      color: "#1E3A8A",
                      lineHeight: 1.1,
                    }}
                  >
                    {receipt.donor?.house_number ? `मकान नं. ${receipt.donor.house_number}, ` : ""}
                    {receipt.donor?.address || "ग्राम खुडैल"}
                  </Typography>
                </Box>
              </Box>

              {/* Row 3: अक्षरी रु. (Amount in Words) */}
              <Box sx={{ display: "flex", alignItems: "flex-end", width: "100%" }}>
                <Typography
                  sx={{
                    fontWeight: 800,
                    color: "#C2410C",
                    fontSize: { xs: "1rem", sm: "1.15rem" },
                    minWidth: { xs: 75, sm: 90 },
                  }}
                >
                  अक्षरी रु.
                </Typography>
                <Box
                  sx={{
                    flex: 1,
                    borderBottom: "2px dotted #C2410C",
                    pb: 0.25,
                    px: 1.5,
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: "'Kalam', 'Caveat', 'Patrick Hand', cursive, serif",
                      fontWeight: 800,
                      fontSize: { xs: "1.2rem", sm: "1.35rem" },
                      color: "#1E3A8A",
                      lineHeight: 1.1,
                    }}
                  >
                    {hindiWords}
                  </Typography>
                </Box>
              </Box>

              {/* Row 4: बाबत (Purpose) ......... सधन्यवाद प्राप्त हुए। */}
              <Box sx={{ display: "flex", alignItems: "flex-end", width: "100%" }}>
                <Typography
                  sx={{
                    fontWeight: 800,
                    color: "#C2410C",
                    fontSize: { xs: "1rem", sm: "1.15rem" },
                    minWidth: { xs: 65, sm: 80 },
                  }}
                >
                  बाबत
                </Typography>
                <Box
                  sx={{
                    flex: 1,
                    borderBottom: "2px dotted #C2410C",
                    pb: 0.25,
                    px: 1.5,
                  }}
                >
                  <Typography
                    sx={{
                      fontFamily: "'Kalam', 'Caveat', 'Patrick Hand', cursive, serif",
                      fontWeight: 800,
                      fontSize: { xs: "1.2rem", sm: "1.35rem" },
                      color: "#1E3A8A",
                      lineHeight: 1.1,
                    }}
                  >
                    {receipt.event?.name || "गणेश उत्सव एवं नवदुर्गा उत्सव दान सहयोग"}
                    {receipt.notes ? ` (${receipt.notes})` : ""}
                  </Typography>
                </Box>
                <Typography
                  sx={{
                    fontWeight: 800,
                    color: "#C2410C",
                    fontSize: { xs: "0.95rem", sm: "1.1rem" },
                    pl: 1.5,
                    whiteSpace: "nowrap",
                  }}
                >
                  सधन्यवाद प्राप्त हुए।
                </Typography>
              </Box>
            </Stack>

            {/* Bottom Row: Red Rupee Amount Box (Left) | Signature (Right) */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                mt: 4,
                pt: 1,
              }}
            >
              {/* Rupee Amount Box (Exact Red Outline Box from Photo) */}
              <Box>
                <div
                  style={{
                    display: "inline-block",
                    border: "3px solid #D84315",
                    borderRadius: "4px",
                    padding: "6px 18px",
                    backgroundColor: "#FFF8F0",
                    minWidth: "140px",
                    textAlign: "center",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Segoe UI', 'Arial', sans-serif",
                      fontSize: "26px",
                      fontWeight: "900",
                      color: "#D84315",
                      marginRight: "6px",
                      lineHeight: "1.2",
                    }}
                  >
                    ₹
                  </span>
                  <span
                    style={{
                      fontFamily: "'Segoe UI', 'Arial', sans-serif",
                      fontSize: "28px",
                      fontWeight: "900",
                      color: "#1E3A8A",
                      letterSpacing: "1px",
                      lineHeight: "1.2",
                    }}
                  >
                    {amount}/-
                  </span>
                </div>

                {isPartial && (
                  <Typography
                    variant="caption"
                    sx={{
                      display: "block",
                      color: "#D84315",
                      fontWeight: 700,
                      mt: 0.5,
                      fontSize: "0.78rem",
                    }}
                  >
                    (आंशिक प्राप्त • कुल संकल्प: ₹{pledgedAmount} | शेष बाकी: ₹{remainingAmount})
                  </Typography>
                )}

                {isUnpaid && (
                  <Typography
                    variant="caption"
                    sx={{
                      display: "block",
                      color: "#D84315",
                      fontWeight: 700,
                      mt: 0.5,
                      fontSize: "0.78rem",
                    }}
                  >
                    (बाकी चंदा / संकल्प • ₹{pledgedAmount} Due)
                  </Typography>
                )}
              </Box>

              {/* Authorized Signatory */}
              <Box sx={{ textAlign: "right" }}>
                <Box
                  sx={{
                    fontFamily: "'Kalam', 'Caveat', 'Patrick Hand', cursive, serif",
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    color: "#1E3A8A",
                    mb: 0.5,
                  }}
                >
                  {receipt.collector?.name ? `हस्ता: ${receipt.collector.name}` : ""}
                </Box>
                <Typography
                  sx={{
                    fontWeight: 800,
                    color: "#C2410C",
                    fontSize: { xs: "1rem", sm: "1.15rem" },
                  }}
                >
                  हस्ता. प्राप्तकर्ता
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", fontSize: "0.72rem" }}>
                  (अधिकृत संग्रहकर्ता)
                </Typography>
              </Box>
            </Box>
          </Box>
        </Paper>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* 2. MODERN DIGITAL SAAS RECEIPT MODE                                  */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {receiptStyle === "modern" && (
        <Paper
          ref={receiptRef}
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 4, md: 5 },
            borderRadius: radius.lg,
            border: "1px solid",
            borderColor: "divider",
            backgroundColor: "background.paper",
            boxShadow: (theme) =>
              theme.palette.mode === "dark" ? shadows.card.dark : shadows.card.light,
            position: "relative",
            overflow: "hidden",
            "@media print": {
              boxShadow: "none",
              border: "1px solid #ddd",
              p: 3,
              m: 0,
              width: "100%",
            },
          }}
        >
          {/* Top Decorative Gradient Ribbon */}
          <Box
            sx={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "6px",
              background: colors.brand.gradient,
            }}
          />

          {/* Letterhead Header */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              pb: 3,
              borderBottom: "1.5px dashed",
              borderColor: "divider",
            }}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <GaneshJiIllustration size={52} color="#6366F1" />
              <Box>
                <Typography variant="h6" fontWeight={800} color="text.primary">
                  {orgName}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {orgSubtitle}
                </Typography>
              </Box>
            </Stack>

            <Box
              sx={{
                px: 1.5,
                py: 0.5,
                borderRadius: "20px",
                background: colors.brand.subtleBg,
                color: colors.brand[600],
                fontWeight: 800,
                fontSize: "0.75rem",
                textTransform: "uppercase",
              }}
            >
              <VerifiedIcon sx={{ fontSize: 16, verticalAlign: "middle", mr: 0.5 }} />
              Official Receipt
            </Box>
          </Box>

          {/* Meta Grid */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
              gap: 2,
              my: 3,
              p: 2,
              borderRadius: radius.md,
              backgroundColor: "action.hover",
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                Receipt Number
              </Typography>
              <Typography variant="body1" fontWeight={800} color="primary.main">
                {receiptNo}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                Date & Time Issued
              </Typography>
              <Typography variant="body2" fontWeight={700}>
                {formattedDateFull}
              </Typography>
            </Box>
            <Box sx={{ textAlign: { sm: "right" } }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                Status
              </Typography>
              <Box sx={{ mt: 0.5, display: "flex", justifyContent: { xs: "flex-start", sm: "flex-end" } }}>
                {isPartial ? (
                  <Chip size="small" label={`🟡 Partial (₹${remainingAmount.toLocaleString("en-IN")} Due)`} color="warning" sx={{ fontWeight: 700 }} />
                ) : isUnpaid ? (
                  <Chip size="small" label="⚪ Unpaid Pledge (Due)" color="default" sx={{ fontWeight: 700 }} />
                ) : (
                  <StatusBadge status="completed" label="Verified & Paid" />
                )}
              </Box>
            </Box>
          </Box>

          {/* Details 2-Col Grid */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
              gap: 2.5,
              mb: 3,
            }}
          >
            <Box sx={{ p: 2, borderRadius: radius.md, border: "1px solid", borderColor: "divider" }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                Donor Particulars
              </Typography>
              <Typography variant="h6" fontWeight={800} sx={{ mt: 0.5 }}>
                {receipt.donor?.name || "Community Member"}
              </Typography>
              {receipt.donor?.house_number && (
                <Typography variant="body2" color="text.secondary">
                  House / Flat: <strong>{receipt.donor.house_number}</strong>
                </Typography>
              )}
              {receipt.donor?.mobile && (
                <Typography variant="body2" color="text.secondary">
                  Mobile: <strong>+91 {receipt.donor.mobile}</strong>
                </Typography>
              )}
            </Box>

            <Box sx={{ p: 2, borderRadius: radius.md, border: "1px solid", borderColor: "divider" }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                Campaign / Purpose
              </Typography>
              <Typography variant="h6" fontWeight={800} sx={{ mt: 0.5 }}>
                {receipt.event?.name || "General Contribution"}
              </Typography>
              {receipt.collector?.name && (
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                  Collected By: <strong>{receipt.collector.name}</strong>
                </Typography>
              )}
            </Box>
          </Box>

          {/* Amount Box */}
          <Box
            sx={{
              p: 3,
              borderRadius: radius.md,
              background: colors.brand.subtleBg,
              border: "1.5px solid",
              borderColor: colors.brand[200],
              mb: 3,
            }}
          >
            {isPartial || isUnpaid ? (
              <Box>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                      Total Pledged
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="text.primary">
                      ₹{pledgedAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </Typography>
                  </Grid>
                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                      Paid So Far
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="success.main">
                      ₹{paidAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </Typography>
                  </Grid>
                  <Grid item xs={6} sm={4}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                      Balance Due
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="warning.main">
                      ₹{remainingAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </Typography>
                  </Grid>
                </Grid>
                <Typography variant="caption" color="text.secondary" sx={{ fontStyle: "italic", mt: 1.5, display: "block" }}>
                  &ldquo;{englishWords}&rdquo;
                </Typography>
              </Box>
            ) : (
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
                    Total Contribution Received
                  </Typography>
                  <Typography variant="h3" fontWeight={800} color="primary.main" sx={{ my: 0.5 }}>
                    ₹{amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="text.primary" sx={{ fontStyle: "italic" }}>
                    &ldquo;{englishWords}&rdquo;
                  </Typography>
                </Box>
                <StatusBadge status={receipt.payment?.payment_method || "upi"} />
              </Box>
            )}
          </Box>
        </Paper>
      )}
    </Box>
  );
}