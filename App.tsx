import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { 
  Wand2, RefreshCw, Image as ImageIcon, Palette, Layout, Sparkles, ArrowRight, ArrowLeft, Upload, 
  Lightbulb, User, Zap, ListChecks, Home, Check, Move, ExternalLink, Languages, GalleryHorizontalEnd, 
  MessageSquarePlus, Save, Trash2, Database, DownloadCloud, Filter, Link as LinkIcon, Pencil, 
  Smile, Layers, Maximize, Grid, MessageSquare, Send, Bot, BrainCircuit, Fingerprint, ShoppingBag, 
  FileText, Copy, Megaphone, Scissors, BookOpen, Target, HeartHandshake, Camera
} from 'lucide-react';

import { translations, moods, audienceOptions, languageOptions, styleCategories, talentOptions } from './constants';
import { saveToIDB, getFromIDB, clearIDB } from './services/dbService';
import { RetroCard, RetroButton, RetroInput, RetroSelect } from './components/RetroUI';
import { ImageUpload } from './components/ImageUpload';
import { FormattedText } from './components/FormattedText';

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

// Helper to remove data:image/png;base64, prefix for API
const cleanBase64 = (data: string) => {
    return data.split(',')[1];
};

export default function App() {
  const [uiLanguage, setUiLanguage] = useState("id"); 
  const t = translations[uiLanguage]; 

  const [appMode, setAppMode] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const totalSteps = 4;

  const [referenceImage, setReferenceImage] = useState<any>(null); 
  const [productImages, setProductImages] = useState<any[]>([]); 
  const [logoImages, setLogoImages] = useState<any[]>([]); 
  
  const [ideaImage, setIdeaImage] = useState<any>(null); 
  const [productIdeas, setProductIdeas] = useState<any[]>([]);
  const [isAnalyzingProduct, setIsAnalyzingProduct] = useState(false);

  const [remakeImage, setRemakeImage] = useState<any>(null);
  const [isAnalyzingRemake, setIsAnalyzingRemake] = useState(false);
  
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});

  const [carouselSlideCount, setCarouselSlideCount] = useState("Pilihan Terbaik Sesuai Topik (Auto)");
  const [isGeneratingCarouselOutline, setIsGeneratingCarouselOutline] = useState(false);
  const [carouselFaceless, setCarouselFaceless] = useState(false);
  const [carouselUrl, setCarouselUrl] = useState("");
  const [isAnalyzingCarouselLink, setIsAnalyzingCarouselLink] = useState(false);
  const [carouselSourceMode, setCarouselSourceMode] = useState("manual");

  const [concept, setConcept] = useState("");
  const [contentBlueprint, setContentBlueprint] = useState<any>(null); 
  
  const [targetAudience, setTargetAudience] = useState("✨ Pilihan Terbaik Sesuai Topik (Auto)");
  const [posterLanguage, setPosterLanguage] = useState("Bahasa Indonesia"); 
  const [contactInfo, setContactInfo] = useState("");
  const [talentType, setTalentType] = useState("Pilihan Terbaik Sesuai Tema (Auto)"); 
  
  // New Talent State
  const [talentMode, setTalentMode] = useState<'select' | 'upload'>('select');
  const [talentImage, setTalentImage] = useState<any>(null);
  const [talentDescription, setTalentDescription] = useState("");

  const [selectedCTA, setSelectedCTA] = useState("auto");

  const [style, setStyle] = useState("AI_AUTO_STYLE");
  const [selectedStyleCategory, setSelectedStyleCategory] = useState("SEMUA KATEGORI"); 
  const [mood, setMood] = useState("Pilihan Terbaik Sesuai Visual Style");
  const [aspectRatio, setAspectRatio] = useState("4:5 (IG Portrait)");
  const [customDimensions, setCustomDimensions] = useState({ w: "1080", h: "1350", unit: "px" });
  
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [captions, setCaptions] = useState<Record<string, string> | null>(null);
  const [isGeneratingCaptions, setIsGeneratingCaptions] = useState(false);
  
  const [logoPosition, setLogoPosition] = useState("top-right"); 
  const [logoScale, setLogoScale] = useState(1); 

  // Knowledge Base State
  const [knowledgeText, setKnowledgeText] = useState("");
  const [knowledgeFiles, setKnowledgeFiles] = useState<{mimeType: string, data: string, name: string}[]>([]);
  const [knowledgeTab, setKnowledgeTab] = useState<"text" | "file">("text");

  // Strategy & Humanize State
  const [contentStrategy, setContentStrategy] = useState("auto");
  const [humanizeContent, setHumanizeContent] = useState(false);
  
  const [isGeneratingText, setIsGeneratingText] = useState(false);
  const [isGeneratingIdea, setIsGeneratingIdea] = useState(false); 
  const [isGeneratingAutoIdea, setIsGeneratingAutoIdea] = useState(false); 
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  
  const [error, setError] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [saveStatus, setSaveStatus] = useState(""); 

  const [chatMessages, setChatMessages] = useState<any[]>([
      { role: 'model', text: 'Halo! 👋 Saya HypeBot. Mau bikin carousel tentang apa hari ini? Ceritain ide kamu atau upload foto produk, biar aku bantu susun konsepnya!' }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isChatting, setIsChatting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadBrandKit = async () => {
    const savedContact = localStorage.getItem('hype_contact_info');
    if (savedContact) setContactInfo(savedContact);
    const savedLogos = await getFromIDB('brand_logos');
    if (savedLogos && Array.isArray(savedLogos) && savedLogos.length > 0) setLogoImages(savedLogos);
    const savedProducts = await getFromIDB('brand_products');
    if (savedProducts && Array.isArray(savedProducts) && savedProducts.length > 0) setProductImages(savedProducts);
    if (savedContact || (savedLogos && Array.isArray(savedLogos) && savedLogos.length > 0) || (savedProducts && Array.isArray(savedProducts) && savedProducts.length > 0)) {
        setSaveStatus("loaded");
        setTimeout(() => setSaveStatus(""), 3000);
    }
  };

  useEffect(() => { loadBrandKit(); }, []);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatMessages]);

  const saveBrandKit = async () => {
      localStorage.setItem('hype_contact_info', contactInfo);
      let logoPromise = logoImages.length > 0 ? saveToIDB('brand_logos', logoImages) : Promise.resolve();
      let productPromise = productImages.length > 0 ? saveToIDB('brand_products', productImages) : Promise.resolve();
      await Promise.all([logoPromise, productPromise]);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus(""), 3000);
  };

  const clearBrandKit = async () => {
      localStorage.removeItem('hype_contact_info');
      await clearIDB();
      setLogoImages([]); setProductImages([]); setContactInfo("");
      setSaveStatus("clear"); setTimeout(() => setSaveStatus(""), 3000);
  };

  const calculateSmartSlideCount = (modeString: string, topicString: string) => {
    // Force 8 slides for VORTEX strategy
    if (contentStrategy === 'vortex') return 8;

    if (modeString !== "Pilihan Terbaik Sesuai Topik (Auto)") {
        return parseInt(modeString);
    }
    
    // Improved Regex to detect listicle numbers like "5 Tips", "Top 7", "3 Cara"
    // We prioritize numbers that look like counts (1-20) and ignore years like 2024
    const listPattern = /^\s*(\d+)\s+/; // Starts with number "5 Tips..."
    const embeddedPattern = /\b(\d+)\s+(tips|cara|langkah|ide|rahasia|kesalahan|tanda|hal|ways|steps|secrets)\b/i; // "Top 5 Tips"
    
    let detectedCount = 0;
    
    const matchStart = topicString.match(listPattern);
    const matchEmbedded = topicString.match(embeddedPattern);
    
    if (matchStart) {
        detectedCount = parseInt(matchStart[1]);
    } else if (matchEmbedded) {
        detectedCount = parseInt(matchEmbedded[1]);
    }
    
    // Sanity check: Only use detection if count is reasonable (e.g., < 20) to avoid years
    if (detectedCount > 0 && detectedCount < 20) {
         let totalNeeded = detectedCount + 2; // Content + Cover + CTA
         if (totalNeeded > 10) totalNeeded = 10; 
         if (totalNeeded < 5) totalNeeded = 5;
         return totalNeeded;
    }
    
    // Default fallback if no specific number found
    return 8; 
  };

  const getEffectiveAudience = () => { 
      if (targetAudience === "✨ Pilihan Terbaik Sesuai Topik (Auto)") {
          return "AUTO_DETECT_FROM_TOPIC";
      }
      return targetAudience === "Custom (Tulis Sendiri)" ? (customInputs.customTargetAudience || "General Audience") : targetAudience; 
  };

  const resetAllState = () => {
      setAppMode(null); setStep(1); setReferenceImage(null); setProductImages([]); setLogoImages([]); setConcept("");
      setContentBlueprint(null); setTargetAudience("✨ Pilihan Terbaik Sesuai Topik (Auto)"); setPosterLanguage("Bahasa Indonesia");
      setCustomInputs({}); setContactInfo(""); setTalentType("Pilihan Terbaik Sesuai Tema (Auto)"); setStyle("AI_AUTO_STYLE");
      setSelectedStyleCategory("SEMUA KATEGORI"); setMood("Pilihan Terbaik Sesuai Visual Style"); setAspectRatio("4:5 (IG Portrait)");
      setCustomDimensions({ w: "1080", h: "1350", unit: "px" }); setGeneratedPrompt(""); setGeneratedImage(null); setLogoScale(1);
      setError(null); setRemakeImage(null); setCarouselSlideCount("Pilihan Terbaik Sesuai Topik (Auto)"); setCarouselFaceless(false);
      setCarouselUrl(""); setCarouselSourceMode("manual");
      setChatMessages([{ role: 'model', text: 'Halo! 👋 Saya HypeBot. Mau bikin carousel tentang apa hari ini? Ceritain ide kamu atau upload foto produk, biar aku bantu susun konsepnya!' }]);
      setSelectedCTA("auto");
      setIdeaImage(null); setProductIdeas([]); setIsAnalyzingProduct(false);
      setCaptions(null); setIsGeneratingCaptions(false);
      setKnowledgeText("");
      setKnowledgeFiles([]);
      setKnowledgeTab("text");
      setContentStrategy("auto");
      setHumanizeContent(false);
      setTalentMode('select');
      setTalentImage(null);
      setTalentDescription("");
  };

  const handleModeSelect = (mode: string) => { 
      setAppMode(mode); setStep(1); setContentBlueprint(null); setError(null);
      if (mode === 'remake') {
          setRemakeImage(null); setContactInfo(""); setProductImages([]); setLogoImages([]); setStyle("Sama Seperti Gaya Referensi"); 
      }
      if (mode === 'direct') {
          setCarouselSourceMode('manual');
      }
  };
  const handleHome = () => { resetAllState(); };
  const handleNext = () => { if (step < totalSteps) setStep(step + 1); };
  const handleBack = () => { if (step > 1) setStep(step - 1); };

  const handleInputChange = (setter: any, value: any) => { setter(value); setContentBlueprint(null); if (appMode !== 'direct' && setter !== setConcept) setConcept(""); };
  const handleCustomInputChange = (key: string, value: any) => { setCustomInputs(prev => ({ ...prev, [key]: value })); setContentBlueprint(null); setConcept(""); };
  const handleBlueprintChange = (key: string, value: any) => { setContentBlueprint((prev: any) => ({ ...prev, [key]: value })); };
  
  const handleKnowledgeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      
      // Basic validation
      if (file.type === "application/pdf") {
          reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            setKnowledgeFiles([{ mimeType: "application/pdf", data: base64, name: file.name }]);
          };
          reader.readAsDataURL(file);
      } else if (file.type.includes("text") || file.name.endsWith(".txt") || file.name.endsWith(".md")) {
          reader.onload = () => {
             setKnowledgeText(reader.result as string);
             setKnowledgeTab("text");
          };
          reader.readAsText(file);
      } else {
          // Fallback allow upload for pdfs with weird mime types or try generic
          reader.onload = () => {
            if(file.name.endsWith(".pdf")) {
                const base64 = (reader.result as string).split(',')[1];
                setKnowledgeFiles([{ mimeType: "application/pdf", data: base64, name: file.name }]);
            } else {
                alert("Format ini belum didukung penuh. Mohon gunakan PDF atau Text.");
            }
          };
          reader.readAsDataURL(file);
      }
    }
  };

  const isNextButtonDisabled = () => {
      if (step === totalSteps && isGeneratingText) return true;
      if (appMode === 'direct') return false; 
      
      if (appMode === 'remake') {
          if (step === 1 && !remakeImage) return true;
          if (step === 2 && !customInputs.carouselTopic) return true;
          if (step === 3 && !contentBlueprint) return true;
      }
      if (appMode === 'wizard') {
          if (step === 1 && !customInputs.carouselTopic) return true;
          if (step === 3 && !contentBlueprint) return true;
      }
      return false;
  };

  const openGemini = () => window.open('https://gemini.google.com/', '_blank');

  const handleSendMessage = async () => {
      if (!chatInput.trim()) return;
      const userMsg = { role: 'user', text: chatInput };
      setChatMessages(prev => [...prev, userMsg]);
      setChatInput("");
      setIsChatting(true);

      try {
          const historyParts = chatMessages.map(m => ({ role: m.role, parts: [{ text: m.text }] }));
          historyParts.push({ role: 'user', parts: [{ text: userMsg.text }] });

          const systemPrompt = `
          Role: HypeBot, a creative creative assistant for a Carousel Generator App.
          Goal: Help the user refine their carousel content ideas. 
          Style: Punchy, fun, helpful, using Indonesian slang (gaul) appropriately but professional.
          
          Instructions:
          1. Ask clarifying questions if the topic is vague (e.g. "Untuk audiens siapa?", "Mau gaya formal atau santai?").
          2. If the user provides a topic, suggest a quick 3-5 slide outline to confirm.
          3. Keep responses short (under 50 words unless summarizing).
          4. When the user seems happy with the idea, encourage them to click "NEXT" or "GENERATE PROMPT".
          `;

          const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash-preview-09-2025', 
              contents: historyParts,
              config: {
                systemInstruction: systemPrompt
              }
          });
          
          const reply = response.text || "Maaf, lagi ngelag dikit. Coba lagi ya!";
          setChatMessages(prev => [...prev, { role: 'model', text: reply }]);
      } catch (e) {
          console.error(e);
          setChatMessages(prev => [...prev, { role: 'model', text: "Error connecting to AI." }]);
      } finally {
          setIsChatting(false);
      }
  };

  const generateIdeasFromProduct = async () => {
      if (!ideaImage) { setError("Upload foto produk dulu ya!"); return; }
      setIsAnalyzingProduct(true); setError(null);
      try {
          const prompt = `
          Analyze this product image. Generate 3 distinct carousel topic ideas to promote it.
          1. EDUCATIONAL (Tips/How-to)
          2. SOFT SELL (Story/Problem-Solution)
          3. HARD SELL (Features/Benefits)
          
          Output JSON strictly: 
          [
            {"label": "Edukasi", "value": "Judul Topik Edukasi yang Menarik"},
            {"label": "Cerita/Soft Sell", "value": "Judul Topik Storytelling yang Menarik"},
            {"label": "Promo/Hard Sell", "value": "Judul Topik Promo yang Hard Sell"}
          ]
          `;
          
          const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash-preview-09-2025',
              contents: {
                  parts: [
                      { text: prompt },
                      { inlineData: { mimeType: "image/png", data: cleanBase64(ideaImage) } }
                  ]
              },
              config: { responseMimeType: "application/json" }
          });

          const result = JSON.parse(response.text || '[]');
          if (result && Array.isArray(result)) {
              setProductIdeas(result);
              if (!productImages.includes(ideaImage)) {
                  setProductImages(prev => [...prev, ideaImage]);
              }
          }
      } catch (e: any) { setError("Gagal analisa produk: " + e.message); } finally { setIsAnalyzingProduct(false); }
  };

  const handleAutoFill = async (topicOverride: string | null = null) => {
      setIsAutoFilling(true); setError(null);
      try {
          const lang = posterLanguage;
          const audience = getEffectiveAudience();
          const existingSeed = topicOverride || customInputs.carouselTopic;
          let contextInstruction = existingSeed && existingSeed.length > 2 
             ? `SMART CONTEXT: User has Topic: "${existingSeed}". AUTO-COMPLETE the missing outline.` 
             : "CONTEXT: Generate a CREATIVE, TRENDING educational/business topic from scratch.";
          
          if (knowledgeText) {
             contextInstruction += `\n\n[USER KNOWLEDGE BASE / CONTEXT]:\n${knowledgeText}\n(Use this knowledge to flesh out the content)`;
          }

          if (contentStrategy === 'auto') {
              contextInstruction += `\n\n[STRATEGY: AUTO-DETECT]: Analyze the topic and audience. Choose the best viral content framework (e.g. VORTEX, Storytelling, Direct List) for maximum engagement.`;
          } else if (contentStrategy === 'vortex') {
              contextInstruction += `\n\n[STRATEGY: V.O.R.T.E.X 2026]: Generate a topic with a 'Negative Hook' or 'Result Hook'. Avoid generic titles. Example: "Why X is Dead" or "How I got Y without Z".`;
          }

          let ctaAction = selectedCTA === 'custom' ? (customInputs.customCTA || "Custom Action") : (t.ctaOptions[selectedCTA] || selectedCTA);
          
          if (selectedCTA === 'auto') {
              ctaAction = "AUTO_GENERATE_BEST_CTA_FOR_TOPIC";
              contextInstruction += "\n\n[CTA INSTRUCTION]: Please generate the most effective Call to Action (CTA) for this topic and audience (e.g. 'Save this', 'DM me', 'Click Link').";
          }

          const prompt = `Task: Generate complete Carousel concept. 
          Audience: ${audience}. Language: ${lang} (STRICTLY). 
          ${contextInstruction}
          
          STRUCTURE REQUIREMENT:
          - SLIDE 1: Must be a COVER with a Hook/Headline.
          - MIDDLE SLIDES: Content.
          - LAST SLIDE: Must be a CLOSING with this specific Call to Action: "${ctaAction}".
          
          Output JSON: {"topic": "Viral Topic Title", "outline": "Slide 1: [Hook]... Slide 2... Slide 5: [Action: ${ctaAction}]"}`;
          
          const parts: any[] = [{ text: prompt }];
          if (productImages.length > 0) {
             parts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(productImages[0]) } });
          } else if (carouselSourceMode === 'product' && ideaImage) {
             parts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(ideaImage) } });
          }

          knowledgeFiles.forEach(f => {
             parts.push({ inlineData: { mimeType: f.mimeType, data: f.data } });
          });

          const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash-preview-09-2025',
              contents: { parts: parts },
              config: { responseMimeType: "application/json" }
          });

          const result = JSON.parse(response.text || '{}');
          handleCustomInputChange('carouselTopic', result.topic || customInputs.carouselTopic);
          handleBlueprintChange('content_slides', result.outline);
          handleBlueprintChange('headline', result.topic);
      } catch (e: any) { setError("Gagal auto-fill: " + e.message); } finally { setIsAutoFilling(false); }
  };

  const handleAutoIdea = async () => {
    setIsGeneratingAutoIdea(true); setError(null);
    try {
        const lang = posterLanguage;
        const audience = getEffectiveAudience();
        const currentValue = customInputs.carouselTopic;
        let context = productImages.length > 0 ? "Focus on input image content." : (currentValue && currentValue.length > 2 ? `Expand user topic: "${currentValue}".` : "Generate RANDOM trending topic.");
        const prompt = `Generate 1 viral Microblog/Carousel Topic Title. Audience: ${audience}. Language: ${lang}. ${context} Output ONLY topic text.`;
        const parts: any[] = [{ text: prompt }];
        if (productImages.length > 0) parts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(productImages[0]) } });
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-preview-09-2025',
            contents: { parts: parts }
        });

        if(response.text) handleCustomInputChange('carouselTopic', response.text.trim());
    } catch (e: any) { setError("Gagal cari ide: " + e.message); } finally { setIsGeneratingAutoIdea(false); }
  };

  const handleReferenceUpload = (imgData: any) => { if (imgData) { setStyle("Sesuai Referensi"); setMood("Pilihan Terbaik Sesuai Visual Style"); setTalentType("Pilihan Terbaik Sesuai Referensi"); }};

  const handleAnalyzeRemakePoster = async () => {
    if (!remakeImage) return;
    setIsAnalyzingRemake(true); setError(null);
    try {
        const prompt = `Task: Analyze visual style and text. Extract: 1. Topic 2. Outline. Output valid JSON: { "topic": "...", "outline": "..." }`;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-preview-09-2025',
            contents: {
                parts: [
                    { text: prompt },
                    { inlineData: { mimeType: "image/png", data: cleanBase64(remakeImage) } }
                ]
            },
            config: { responseMimeType: "application/json" }
        });
        const result = JSON.parse(response.text || '{}');
        if (result) { handleCustomInputChange('carouselTopic', result.topic); handleBlueprintChange('content_slides', result.outline); handleBlueprintChange('headline', result.topic); }
    } catch (e: any) { setError("Gagal analisa gambar: " + e.message); } finally { setIsAnalyzingRemake(false); }
  };

  const generateCarouselOutline = async () => {
    if (!customInputs.carouselTopic) { setError("Isi topiknya dulu!"); return; }
    setIsGeneratingCarouselOutline(true); setError(null);
    try {
        const slideCount = calculateSmartSlideCount(carouselSlideCount, customInputs.carouselTopic);
        
        const prompt = `Task: Create ${slideCount}-slide outline. Topic: "${customInputs.carouselTopic}". Audience: ${getEffectiveAudience()}. Lang: ${posterLanguage}. Format: Slide 1: [Text]...`;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-preview-09-2025',
            contents: { parts: [{ text: prompt }] }
        });
        
        if (response.text) {
            let text = response.text.trim();
            text = text.replace(/```json/gi, '').replace(/```/g, '').trim();
            handleBlueprintChange('content_slides', text); handleBlueprintChange('headline', customInputs.carouselTopic);
        }
    } catch (e: any) { setError("Gagal outline: " + e.message); } finally { setIsGeneratingCarouselOutline(false); }
  };
  
  const generateCarouselFromLink = async () => {
    if (!carouselUrl) { setError("Masukkan Link URL dulu!"); return; }
    setIsAnalyzingCarouselLink(true); setError(null);
    try {
        const slideCount = carouselSlideCount === "Pilihan Terbaik Sesuai Topik (Auto)" ? 7 : parseInt(carouselSlideCount);
        
        const prompt = `Task: Analyze URL: ${carouselUrl}. Extract Topic & ${slideCount}-slide Outline for Carousel. Audience: ${getEffectiveAudience()}. Lang: ${posterLanguage}. Output valid JSON: { "topic": "...", "outline": "..." }`;
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview', 
            contents: prompt,
            config: { tools: [{ googleSearch: {} }] }
        });
        
        let text = response.text || "";
        if (text) {
            text = text.replace(/```json/gi, '').replace(/```/g, '').trim();
            try {
                const result = JSON.parse(text);
                setCustomInputs(prev => ({ ...prev, carouselTopic: result.topic })); setContentBlueprint({ headline: result.topic, content_slides: result.outline });
            } catch (jsonError) {
                const inferredTopic = text.split('\n')[0].length < 100 ? text.split('\n')[0] : "Hasil Rangkuman Link";
                setCustomInputs(prev => ({ ...prev, carouselTopic: inferredTopic })); setContentBlueprint({ headline: inferredTopic, content_slides: text });
            }
        }
    } catch (e) { setError("Gagal baca link."); } finally { setIsAnalyzingCarouselLink(false); }
  };

  const handleAnalyzeLinkForChat = async () => {
      if (!carouselUrl) { setError("Masukkan Link URL dulu!"); return; }
      setIsAnalyzingCarouselLink(true); setError(null);
      try {
          const prompt = `Task: Analyze URL: ${carouselUrl}. Extract Topic & Summary. Audience: ${getEffectiveAudience()}. Lang: ${posterLanguage}. Output valid JSON: { "topic": "...", "summary": "..." }`;
          const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: prompt,
            config: { tools: [{ googleSearch: {} }] }
          });
          
          let text = response.text || "";
          if (text) {
              text = text.replace(/```json/gi, '').replace(/```/g, '').trim();
              let result;
              try { result = JSON.parse(text); } 
              catch (e) { result = { topic: "Rangkuman Link", summary: text }; }
              
              setCustomInputs(prev => ({ ...prev, carouselTopic: result.topic }));
              setChatMessages(prev => [...prev, {role: 'model', text: `🔗 Link berhasil dibaca!\n\nTopik: ${result.topic}\nRingkasan: ${result.summary.substring(0, 150)}...\n\nMau kita kembangin topik ini?`}]);
          }
      } catch (e) { setError("Gagal baca link."); } finally { setIsAnalyzingCarouselLink(false); }
  };

  const handleAnalyzeProductForChat = async () => {
      if (!ideaImage) { setError("Upload foto produk dulu ya!"); return; }
      setIsAnalyzingProduct(true); setError(null);
      try {
           const prompt = `
          Analyze this product image. Generate 3 distinct carousel topic ideas to promote it.
          1. EDUCATIONAL (Tips/How-to)
          2. SOFT SELL (Story/Problem-Solution)
          3. HARD SELL (Features/Benefits)
          
          Output JSON strictly: 
          [
            {"label": "Edukasi", "value": "Judul Topik Edukasi yang Menarik"},
            {"label": "Cerita/Soft Sell", "value": "Judul Topik Storytelling yang Menarik"},
            {"label": "Promo/Hard Sell", "value": "Judul Topik Promo yang Hard Sell"}
          ]
          `;
          const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash-preview-09-2025',
              contents: {
                  parts: [
                      { text: prompt },
                      { inlineData: { mimeType: "image/png", data: cleanBase64(ideaImage) } }
                  ]
              },
              config: { responseMimeType: "application/json" }
          });
          const result = JSON.parse(response.text || '[]');
          if (result && Array.isArray(result)) {
              setProductIdeas(result);
              if (!productImages.includes(ideaImage)) {
                  setProductImages(prev => [...prev, ideaImage]);
              }
          }
      } catch (e: any) { setError("Gagal analisa produk: " + e.message); } finally { setIsAnalyzingProduct(false); }
  };

  const handleSelectProductIdeaChat = (idea: any) => {
      setCustomInputs(prev => ({ ...prev, carouselTopic: idea.value }));
      setChatMessages(prev => [
          ...prev, 
          {role: 'user', text: `Aku pilih ide ini: ${idea.value}`},
          {role: 'model', text: `Siap! Ide "${idea.value}" menarik banget. Kita kunci ya topiknya. Sekarang, target audiensnya siapa?`}
      ]);
  };

  const generateContentBlueprint = async () => {
    if (appMode === 'remake' && !customInputs.carouselTopic) { setError("Analisa gambar dulu/isi konten."); return; } 
    setIsGeneratingIdea(true); setError(null); setContentBlueprint(null);
    try {
      const slideCount = calculateSmartSlideCount(carouselSlideCount, customInputs.carouselTopic);
      const talentString = talentType === "Custom (Tulis Sendiri)" ? (customInputs.customTalent || "Custom Model") : talentType;
      const facelessString = carouselFaceless ? "Faceless Style (No faces)" : "Visible Faces";
      let inputDetails = `TOPIC: ${customInputs.carouselTopic}, TOTAL SLIDES: ${slideCount}, AUDIENCE: ${getEffectiveAudience()}, TALENT: ${talentString}, FACELESS: ${facelessString}, STYLE: ${style}, MOOD: ${mood}`;
      if (appMode === 'direct') inputDetails = `CONCEPT: ${concept}`;
      const additionalInstrContext = customInputs.additionalInstructions ? `USER EXTRA INSTR: "${customInputs.additionalInstructions}"` : "";
      
      let ctaAction = selectedCTA === 'custom' ? (customInputs.customCTA || "Custom Action") : (t.ctaOptions[selectedCTA] || selectedCTA);
      if (selectedCTA === 'auto') {
          ctaAction = "AUTO_GENERATE_BEST_CTA_FOR_TOPIC";
          inputDetails += "\n[CTA]: AUTO. You MUST choose the best CTA (e.g. Save, DM, Link) based on the topic.";
      }
      
      // KNOWLEDGE & STRATEGY INJECTION
      if (knowledgeText) inputDetails += `\n[KNOWLEDGE BASE/CONTEXT]:\n"${knowledgeText}"\n(Use this knowledge to ensure accuracy and depth)`;

      let strategyInstruction = "";
      if (contentStrategy === 'auto') {
          strategyInstruction = "STRATEGY: AUTO-OPTIMIZED. You MUST analyze the Topic and Audience, then select the most effective content framework (e.g. VORTEX, Storytelling, Educational, Contrarian) for maximum engagement. Do not stick to a generic format if a specific strategy fits better.";
      } else if (contentStrategy === 'vortex') {
          strategyInstruction = `
          *** STRICT V.O.R.T.E.X (2026 Viral Formula) APPLIED ***
          You MUST structure the 8 slides exactly like this:
          Slide 1: VISUAL MAGNET (Negative Hook or Result Hook). Contrast design.
          Slide 2: OPENING THE GAP (Relatable Problem/Conflict). "Wah ini gue banget!".
          Slide 3: REAL-WORLD VALUE (Micro-Step 1 / Before).
          Slide 4: REAL-WORLD VALUE (Micro-Step 2 / Process).
          Slide 5: REAL-WORLD VALUE (Micro-Step 3 / After).
          Slide 6: THE GOLD NUGGET (Contrarian View / Unpopular Opinion).
          Slide 7: ENGAGEMENT LOOP (Active CTA: "Comment 'MAU' to get DM"). *IMPORTANT: Generate a specific Keyword for DM*.
          Slide 8: X-FACTOR (Seamless Loop to Slide 1). Visual connection.
          
          Language Style: Empathetic, Storytelling, Not "Edu-Robot".
          `;
          // Force DM Automation CTA if VORTEX is active, unless user chose something else specifically (though we'll prefer logic here)
          if (selectedCTA === 'auto') ctaAction = "DM Automation Trigger (e.g. 'Ketik MAU')";
      } else if (contentStrategy === 'story') {
          strategyInstruction = "STRATEGY: Emotional Storytelling. Focus on the Hero's Journey (Struggle -> Discovery -> Success). Use 'I' statements.";
      } else if (contentStrategy === 'contrarian') {
          strategyInstruction = "STRATEGY: Contrarian/Polarizing. Challenge common beliefs in the industry. Be bold and slightly provocative.";
      } else if (contentStrategy === 'tothepoint') {
          strategyInstruction = `
          STRATEGY: TO THE POINT (DIRECT EXAMPLES / CHEAT SHEET).
          - GOAL: Provide immediate value/examples without fluff.
          - IF TOPIC IS A LIST (e.g. "30 Phrases"): Select the BEST 5-7 examples that fit the slide count. Don't try to cram all 30 if they don't fit nicely.
          - CONTENT STYLE: "The Item" -> "The Explanation". 
          - EXAMPLE: If topic is "Opening Phrases", content should be: "1. 'Imagine if...' -> Creates curiosity."
          - Avoid generic advice like "Use a hook". Instead give the ACTUAL HOOK to use.
          `;
      }

      if (humanizeContent) {
          strategyInstruction += "\n\n[HUMAN-FIRST AI RULE]: You MUST include at least one slide that mentions a 'Mistake', 'Failure', or 'Vulnerability' experienced by the creator to build trust. Do not be perfect.";
      }

      const promptText = `Role: Creative Art Director. Task: Create "Content Blueprint" for Carousel. 
      Audience: ${getEffectiveAudience()}. Lang: ${posterLanguage}. 
      Inputs: ${inputDetails} ${additionalInstrContext}. 
      
      ${strategyInstruction}

      STRICT SLIDE DISTRIBUTION:
      - You have received a target of ${slideCount} slides.
      - Slide 1 = COVER (Headline + Subhead).
      - Slide ${slideCount} = CTA.
      - This leaves exactly ${slideCount - 2} slides for CONTENT.
      - IF the topic is "5 Tips" (or similar), use exactly the 5 available middle slides for the tips. Do NOT squeeze them into fewer slides.
      
      IMPORTANT: 
      - The OUTLINE must clearly designate Slide 1 as a COVER (Hook).
      - Include a catchy SUBHEADLINE for the cover.
      - MIDDLE SLIDES (Content) must have detailed points and explanations.
      - LAST SLIDE as a CLOSING (Action: ${ctaAction}).
      
      CRITICAL OUTPUT RULE: 
      - Return ONLY Valid JSON. 
      - Output structure: {
          "headline": "...", 
          "subheadline": "...",
          "content_slides": "Slide 2: [Point]... Slide 3...",
          "cta_text": "...",
          "visualDesc": "..."
        }`;
      
      const parts: any[] = [{ text: promptText }];
      productImages.forEach((img) => parts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(img) } }));
      if (appMode === 'remake' && remakeImage) parts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(remakeImage) } });
      
      // Include uploaded talent image context if available
      if (talentMode === 'upload' && talentImage) {
          parts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(talentImage) } });
      }

      knowledgeFiles.forEach(f => {
         parts.push({ inlineData: { mimeType: f.mimeType, data: f.data } });
      });

      const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-preview-09-2025',
          contents: { parts: parts },
          config: { responseMimeType: "application/json" }
      });
      
      let rawText = response.text;
      if (!rawText) throw new Error(`Respon kosong.`);

      const cleanText = (text: string) => {
          if (!text) return "";
          return text.replace(/```json/gi, '').replace(/```/g, '').trim();
      };

      const cleanedText = cleanText(rawText);

      // JSON parsing fallback mechanism
      let result;
      try {
          result = JSON.parse(cleanedText);
      } catch (e) {
          console.warn("JSON Parse Error, trying fallback");
          // Fallback manual structure if JSON fails (rare with responseMimeType but possible)
          result = {
              headline: customInputs.carouselTopic || "Topik Carousel",
              subheadline: "Subjudul Menarik",
              content_slides: cleanedText,
              cta_text: ctaAction,
              visualDesc: "Visual style sesuai pengaturan."
          };
      }
      
      // Sanitization
      if (!result.headline) result.headline = customInputs.carouselTopic || "Judul Topik";
      if (!result.subheadline) result.subheadline = "Subjudul Otomatis";
      if (!result.content_slides) result.content_slides = "Konten slide belum tergenerate. Silakan isi manual.";
      if (!result.cta_text) result.cta_text = ctaAction;
      if (!result.visualDesc) result.visualDesc = "Deskripsi visual standar.";

      // Handle array format for content_slides
      if (typeof result.content_slides === 'object') {
          if (Array.isArray(result.content_slides)) {
              result.content_slides = result.content_slides.join('\n\n');
          } else {
              result.content_slides = Object.entries(result.content_slides).map(([k, v]) => `${k}: ${v}`).join('\n');
          }
      }

      setContentBlueprint(result);
    } catch (err: any) { 
        console.error("Generate Blueprint Error:", err);
        setError("Gagal membuat outline: " + err.message); 
    } finally { 
        setIsGeneratingIdea(false); 
    }
  };

  const generateCaptions = async () => {
    setIsGeneratingCaptions(true); setError(null);
    try {
        const topic = customInputs.carouselTopic || contentBlueprint?.headline || "Topik Carousel";
        const outline = contentBlueprint?.content_slides || "Konten Edukasi/Promosi";
        const audience = getEffectiveAudience();
        const lang = posterLanguage;
        
        const prompt = `
        Act as an expert social media copywriter. Write 10 different captions for a carousel about '${topic}' with this outline: ${outline}. 
        Target Audience: ${audience}. Language: ${lang}.
        
        Formulas to use:
        1. HSO (Hook - Story - Offer)
        2. AIDA (Attention - Interest - Desire - Action)
        3. PAS (Problem - Agitate - Solve)
        4. 3T (Trigger - Target - Twist)
        5. Emotion - Logic - CTA
        6. Value - Proof - CTA
        7. Topic - Benefit - Social Proof - CTA
        8. Conversational (Casual friend)
        9. Teaser - Reveal - Payoff
        10. Sensation - Solution - Transformation
        
        Return ONLY valid JSON (key is formula name, value is caption text including emojis):
        {
          "HSO": "...",
          "AIDA": "...",
          "PAS": "...",
          "3T": "...",
          "EMOTION_LOGIC": "...",
          "VALUE_PROOF": "...",
          "TOPIK_MANFAAT": "...",
          "CONVERSATIONAL": "...",
          "TEASER_REVEAL": "...",
          "SENSATION_SOLUTION": "..."
        }`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-preview-09-2025',
            contents: { parts: [{ text: prompt }] },
            config: { responseMimeType: "application/json" }
        });
        
        const result = JSON.parse(response.text || '{}');
        setCaptions(result);

    } catch (e: any) {
        setError("Gagal generate caption: " + e.message);
    } finally {
        setIsGeneratingCaptions(false);
    }
  };

  const generatePromptText = async () => {
    setError(null); setIsGeneratingText(true); setGeneratedImage(null); setCaptions(null);
    try {
      // 1. DETERMINE VISUAL STYLE & CONTAINER RULES (THE "STYLE ENGINE")
      let containerRules = "";
      let livelinessRules = "";
      let finalStyle = style === "AI_AUTO_STYLE" ? "Select BEST Visual Style fitting Topic/Audience." : style;

      // Helper for styles (matches keyword in style string)
      const s = (keyword: string) => style.includes(keyword);

      // --- SPECIFIC STYLE OVERRIDES ---
      if (s("Journal") || s("Nostalgic") || s("Paper")) {
          containerRules = `
          TEXT CONTAINERS (NOSTALGIC PAPER JOURNAL - REF: MOTHER'S DAY POSTER):
          - BACKGROUND: "Vintage Ruled Notebook Paper" (Lined Paper) texture. MUST have TORN EDGES on the sides. Add subtle creases and age spots.
          - HEADLINE: "Thick Hand-Lettered Marker Script" (Color: Deep Teal #004D40 or Navy Blue). Centered at top.
          - QUOTE/SUBHEAD: "Classic Typewriter" or "Serif" font (Black). Smaller, just below headline.
          - ANNOTATIONS (Important): "Thin Handwritten Pencil/Pen" notes scattered AROUND the central image. MUST have hand-drawn ARROWS pointing from text to image details.
          - POINTS/BODY: "Typewriter" font aligned strictly to the horizontal paper lines.
          - CTA: Handwritten text at bottom or inside a "Doodle Heart/Circle".
          `;
          livelinessRules = "DECORATION: SCATTER DOODLES everywhere: Tiny Hearts (Orange/Mustard), Sparkles/Stars (Teal/Yellow), and Simple Flowers. Vibe: Warm, sentimental, handcrafted, diary entry. ILLUSTRATION STYLE: Semi-realistic Digital Painting or Gouache (Warm emotive characters), NOT Photorealistic.";
      }
      else if (s("Neo-Brutalism") || s("Concrete") || s("Acid") || s("Punk")) {
          containerRules = `
          TEXT CONTAINERS (NEO-BRUTALIST):
          - HEADLINE: Must be on "Duct Tape" strips (Silver/Black), "Spray Paint" stencils, or "Warning Labels".
          - SUBHEAD: On a "Torn Paper" scrap or "Crumpled Receipt".
          - POINTS/BODY: Inside "Windows 95 Dialog Boxes" or "Glitchy Terminal" blocks.
          - CTA: A "Big Red Panic Button" or "Hazard Sign".
          `;
          livelinessRules = "DECORATION: Add rusty staples, wire mesh shadows, graffiti tags, pixel sorting glitches, and scanner dust texture. Make it raw and chaotic.";
      } 
      else if (s("Retro Playful") || s("Y2K") || s("Plastic") || s("90s")) {
          containerRules = `
          TEXT CONTAINERS (Y2K / RETRO):
          - HEADLINE: Inside "Fluffy Cloud" bubbles, "Heart" shapes, or "Neon Pill" buttons.
          - SUBHEAD: On a "Translucent Plastic" card or "Tamagotchi Screen".
          - POINTS/BODY: Inside "Holographic Stickers" or "Notepad Pages" with doodles.
          - CTA: A "Shiny Plastic Button" or "Price Tag".
          `;
          livelinessRules = "DECORATION: Floating 3D emojis, sparkles (✨), butterfly clips, chrome chains, and soft airbrush glow. Make it shiny and dreamy.";
      }
      else if (s("Dark Mode") || s("Annotated") || s("Marker")) {
          containerRules = `
          TEXT CONTAINERS (DARK MODE CREATOR / EDU-TECH - NEW AESTHETIC):
          - BACKGROUND: "Dark Dimmed Home Studio" blur or "Deep Charcoal Gradient".
          - HEADLINE: "Thick Marker Highlight" background (Neon Red #FF3D00, Cyan #00E676, or Yellow #FFD600). The text itself should be slightly slanted or handwritten sans-serif.
          - SUBHEAD: "Hand-drawn Chalk" style on the dark background.
          - POINTS/BODY: White text. Important keywords MUST be highlighted with "Digital Highlighter Strokes".
          - VISUALS: Use "Floating UI Elements" (like Tweet cards, Chat bubbles, Instagram Bio screenshots) tilted in 3D space.
          - ANNOTATIONS: "Hand-drawn Arrows" (White or Neon) pointing from text to visual elements.
          `;
          livelinessRules = "DECORATION: Neon scribbles, notification badges (red dots), cursor icons, and battery/wifi status icons floating. Vibe: Tech-savvy, educational, viral content creator style.";
      }
      else if (s("Authentic") || s("Raw") || s("VORTEX")) {
          containerRules = `
          TEXT CONTAINERS (2026 AUTHENTIC / RAW):
          - BACKGROUND: "High-Quality Raw Phone Photography" style. Slight motion blur allowed. NO stock photo look.
          - HEADLINE: "Minimalist Sans-Serif" white text with subtle drop shadow, OR "Bold Condensed" typography placed seamlessly in the environment (e.g. on a wall or screen).
          - SUBHEAD: Small, clean text.
          - OVERLAY: Very subtle dark overlay only where text is legibility is needed.
          - UI ELEMENTS: Occasional "iPhone Notification" bubble or "Message Bubble" overlay.
          `;
          livelinessRules = "DECORATION: Natural lighting (Golden Hour or Dimmed Room), flash photography aesthetic, candid moments. Feels like a real person's gallery dump.";
      }
      else if (s("Professional") || s("Corporate") || s("Glass") || s("Clean")) {
          containerRules = `
          TEXT CONTAINERS (MODERN PRO):
          - HEADLINE: Floating "Frosted Glass" card (Glassmorphism) or Solid "Swiss Grid" block.
          - SUBHEAD: Clean "Lower Third" bar or transparent overlay.
          - POINTS/BODY: Inside "Minimalist White Cards" with soft drop shadows and rounded corners.
          - CTA: A sleek "Pill-shaped Button" with gradient fill.
          `;
          livelinessRules = "DECORATION: Abstract 3D geometric shapes (spheres, cubes) floating in background, soft bokeh lighting, office plants blur. Make it clean and trustworthy.";
      }
      else if (s("Vintage") || s("Retro") || s("Poster")) {
          containerRules = `
          TEXT CONTAINERS (VINTAGE):
          - HEADLINE: On "Old Parchment" scroll, "Ribbon Banner", or "Vintage Signage".
          - SUBHEAD: Stamped text ink style.
          - POINTS/BODY: On "Polaroid Photo" frames or "Lined Notebook Paper".
          - CTA: A "Wax Seal" or "Vintage Stamp".
          `;
          livelinessRules = "DECORATION: Coffee stains, dried flowers, film grain noise, paperclips, and washi tape holding elements. Make it nostalgic.";
      }
      else if (s("3D") || s("Clay") || s("Kids") || s("Cute")) {
          containerRules = `
          TEXT CONTAINERS (3D CUTE):
          - HEADLINE: "Puffy 3D Bubble" letters or "Clay Tablet".
          - SUBHEAD: On a "Wooden Sign" or "Chalkboard".
          - POINTS/BODY: Inside "Soft Pillows" or "Floating Balloons".
          - CTA: A "Candy Button" or "Toy Block".
          `;
          livelinessRules = "DECORATION: Confetti, plasticine textures, bright pastel colors, soft studio lighting. Make it look like a toy set.";
      }
      else {
          // Default Fallback
          containerRules = `
          TEXT CONTAINERS (HIGH CONTRAST):
          - HEADLINE: Bold "Highlight Marker" background or "Solid Color Block".
          - SUBHEAD: Contrasting color strip.
          - POINTS/BODY: Clear "Card Containers" to separate text from background.
          - CTA: Distinct "Call to Action Button" graphic.
          `;
          livelinessRules = "DECORATION: Dynamic lighting, depth of field (blur), and relevant props fitting the topic. Ensure text is not floating in void.";
      }

      // 2. CONSTRUCT PROMPT
      let ratioCmd = aspectRatio === "Custom" ? ` --ar ${customDimensions.w}:${customDimensions.h}` : (aspectRatio === "1:1 (Square)" ? " --ar 1:1" : " --ar 4:5");
      let targetPageCount = calculateSmartSlideCount(carouselSlideCount, customInputs.carouselTopic);
      
      const currentHeadline = contentBlueprint?.headline || customInputs.carouselTopic || "Main Topic";
      const currentSubhead = contentBlueprint?.subheadline || "Subheadline";
      const currentBody = contentBlueprint?.content_slides || customInputs.carouselTopic || "";
      const currentCTA = contentBlueprint?.cta_text || "Link in Bio";

      let contentSource = "";
      if (appMode === 'remake') {
           contentSource = `REMAKE MODE: Style: ${finalStyle}. Mood: ${mood}. Original Content Blueprint: Headline "${currentHeadline}", Body "${currentBody}"`;
      } else if (appMode === 'direct') {
           const historyText = chatMessages.map(m => `${m.role.toUpperCase()}: ${m.text}`).join('\n');
           contentSource = `DIRECT CHAT MODE. CONTEXT: ${historyText} TASK: Generate prompts based on the latest agreed concept in chat.`;
      } else {
           contentSource = `
           CAROUSEL CONFIGURATION:
           - TOPIC: ${customInputs.carouselTopic}
           - MAIN HEADLINE (SLIDE 1): "${currentHeadline}"
           - SUBHEADLINE (SLIDE 1): "${currentSubhead}"
           - TOTAL SLIDES: ${targetPageCount}
           - TARGET AUDIENCE: ${getEffectiveAudience()}
           - TALENT: ${talentType} ${carouselFaceless ? `(FACELESS: Render characters in 'faceless' style)` : ''}
           - CLOSING CTA TEXT (LAST SLIDE): "${currentCTA}"
           - FOOTER INFO: "${contactInfo}"
           
           REQUIRED CONTENT SLIDES (Middle Slides):
           """
           ${currentBody}
           """
           
           USER EXTRA INSTRUCTIONS: ${customInputs.additionalInstructions || 'None'}
           `;
      }

      const promptParts: any[] = [{ text: "Generate prompt." }];
      let imageLegend = "";
      productImages.forEach((img, idx) => { promptParts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(img) } }); imageLegend += `IMG PROD ${idx+1}, `; });
      if (referenceImage) { promptParts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(referenceImage) } }); imageLegend += `IMG REF, `; }
      logoImages.forEach((img, idx) => { promptParts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(img) } }); imageLegend += `IMG LOGO ${idx+1}, `; });
      if (appMode === 'remake' && remakeImage) { promptParts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(remakeImage) } }); imageLegend += `IMG ORIGINAL`; }

      // Handle Uploaded Talent Image
      if (talentMode === 'upload' && talentImage) {
          promptParts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(talentImage) } });
          imageLegend += `IMG TALENT, `;
          contentSource += `\n[MANDATORY CHARACTER REFERENCE]: Use 'IMG TALENT' as the reference for the main character/model in ALL slides. Make them consistent. Character Context: ${talentDescription}`;
      }

      let brandingRule = "";
      if (logoImages.length > 0 || contactInfo) {
          brandingRule = `+ [MANDATORY BRANDING: Include the Logo ('IMG LOGO') and Footer text '${contactInfo}' in a consistent corner on THIS SLIDE]`;
      }

      const systemInstruction = `Role: AI Art Director & Commercial Typography Expert.
      
      TASK: Generate ${targetPageCount} distinct image prompts for an AI Image Generator (Midjourney/Dall-E).
      
      INPUT DATA:
      - Visual Style: ${finalStyle}
      - Content Source: ${contentSource}
      - Reference Images: ${imageLegend}
      
      COMMERCIAL TYPOGRAPHY RULES (CRITICAL):
      1. **VARIED FONT WEIGHTS**: Instruct the image generator to mix "Ultra Bold Sans-Serif" (for headlines) with "Medium" or "Handwritten" scripts (for annotations/subheads) to create visual hierarchy.
      2. **CREATIVE LETTERFORMS**: For "Dark Mode" or "Brutalist" styles, request "Distorted", "Stretched", or "Pixelated" letterforms. For "Playful", request "Rounded" or "Bubble" type.
      3. **INTEGRATED TEXT**: Text should NOT look like a flat overlay. It must interact with the scene (e.g., "Text behind the subject's head", "Text written on a physical object", "Text with cast shadows on the wall").
      4. **PLAYFUL COMPOSITION**: Use tilt, rotation, and asymmetry. Don't just center everything.

      VISUAL RULES (CRITICAL):
      1. **TEXT CONTAINERS (NO FLOATING TEXT)**:
         ${containerRules}
         *Command: All text MUST be placed inside these specific visual containers. Do not just overlay text on the image.*

      2. **LIVELINESS & DECORATION**:
         ${livelinessRules}
         *Command: The scene must feel alive. Use depth, foreground elements, and dynamic lighting.*

      STRICT CONTENT ADHERENCE RULES:
      1. **SLIDE STRUCTURE**:
         - Slide 1: COVER. Must feature Headline: "${currentHeadline}" + Subheadline: "${currentSubhead}".
         - Slide ${targetPageCount}: CLOSING CTA. Must feature the CTA Text: "${currentCTA}".
         - Slides 2 to ${targetPageCount - 1}: CONTENT SLIDES. Distribute the provided "REQUIRED CONTENT SLIDES" text.
      
      2. **TEXT INCLUSION (MANDATORY)**:
         - For EVERY slide, you MUST explicitly state the text to be written. 
         - Format: **Text display: "THE CLEANED TEXT"**.
         - CRITICAL CLEANING RULE: You MUST REMOVE structural labels, strategy names, and guidelines inside parentheses (e.g., "(REAL-WORLD VALUE)", "(Micro-Step 1)", "(Slide X)"). 
         - ONLY include the actual content intended for the audience.
         - Example Input: "Slide 3: REAL-WORLD VALUE (Micro-Step 1) - 5 Ways to Win"
         - Example Output: **Text display: "5 Ways to Win"**.
         - Do NOT summarize if possible. Use the exact text from the input to ensure accuracy, just remove the strategy metadata.
      
      3. **BRANDING CONSISTENCY**:
         - If a Logo or Footer is provided, YOU MUST include instructions to place them on EVERY SINGLE SLIDE.
      
      OUTPUT FORMAT:
      Return exactly ${targetPageCount} prompts separated by '---'.
      
      Structure for EACH prompt:
      [Subject, Action & Environment] + [Specific Text Container Instructions with "Text display: ..."] + [Typography & Letterform Details] + [Decoration & Lighting Details] ${brandingRule} + ${ratioCmd}
      `;

      const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-preview-09-2025',
          contents: { parts: promptParts },
          config: {
            systemInstruction: systemInstruction
          }
      });
      setGeneratedPrompt(response.text || "");
      setStep(totalSteps);
    } catch (err: any) { setError(t.errorGenPrompt + err.message); } finally { setIsGeneratingText(false); }
  };

  const generateImagePreview = async () => {
    if (!generatedPrompt) return;
    setIsGeneratingImage(true); setError(null);
    try {
        const firstPrompt = generatedPrompt.split("---")[0];
        const response = await ai.models.generateImages({
            model: 'imagen-3.0-generate-001', 
            prompt: `Slide 1: ${firstPrompt}`,
            config: {
                numberOfImages: 1,
                aspectRatio: aspectRatio === '1:1 (Square)' ? '1:1' : '3:4' 
            }
        });
        
        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64EncodeString = response.generatedImages[0].image.imageBytes as string;
            setGeneratedImage(`data:image/png;base64,${base64EncodeString}`);
        } else {
            throw new Error("No image generated");
        }
    } catch (err: any) { setError(t.errorGenImage + err.message); } finally { setIsGeneratingImage(false); }
  };

  const copyToClipboard = (text: string | null = null) => {
    const val = text || generatedPrompt;
    const textarea = document.createElement('textarea'); textarea.value = val; textarea.style.position = 'fixed'; textarea.style.left = '-9999px'; document.body.appendChild(textarea); textarea.select();
    try { document.execCommand('copy'); setCopySuccess(true); setTimeout(() => setCopySuccess(false), 2000); } catch (e) {} document.body.removeChild(textarea);
  };

  const getLogoPositionClass = () => {
      switch(logoPosition) {
          case 'top-left': return 'top-4 left-4'; case 'top-right': return 'top-4 right-4';
          case 'bottom-left': return 'bottom-4 left-4'; case 'bottom-right': return 'bottom-4 right-4'; default: return 'top-4 right-4';
      }
  };

  const renderVisualSettings = () => (
      <>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <RetroCard noHover>
                <div className="flex items-center justify-between mb-3 border-b-4 border-black pb-2"><div className="flex items-center gap-2 font-black text-sm uppercase w-fit"><Palette className="w-5 h-5" /> {t.visualStyle}</div></div>
                <div className="mb-3">
                    <label className="text-[10px] font-black font-mono mb-1 block uppercase text-gray-500 flex items-center gap-1"><Filter className="w-3 h-3"/> FILTER KATEGORI</label>
                    <RetroSelect value={selectedStyleCategory} onChange={(e) => setSelectedStyleCategory(e.target.value)} className="text-xs py-2 bg-gray-100">
                        <option value="SEMUA KATEGORI">SEMUA KATEGORI (ALL)</option>
                        {Object.keys(styleCategories).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </RetroSelect>
                </div>
                <label className="text-[10px] font-black font-mono mb-1 block uppercase text-gray-500">PILIH GAYA VISUAL</label>
                <RetroSelect value={style} onChange={(e) => handleInputChange(setStyle, e.target.value)}>
                    <option value="AI_AUTO_STYLE">{t.autoStyleOption}</option>
                    {referenceImage && <option value="Sesuai Referensi">★ Match Reference Image</option>}
                    {selectedStyleCategory === "SEMUA KATEGORI" ? Object.entries(styleCategories).map(([c, o]) => <optgroup key={c} label={c}>{o.map(s => <option key={s} value={s}>{s}</option>)}</optgroup>) : styleCategories[selectedStyleCategory]?.map(s => <option key={s} value={s}>{s}</option>)}
                </RetroSelect>
            </RetroCard>
            <RetroCard noHover>
                <div className="flex items-center gap-2 font-black text-sm uppercase mb-3 border-b-4 border-black pb-2 w-fit"><Wand2 className="w-5 h-5" /> {t.mood}</div>
                <RetroSelect value={mood} onChange={(e) => handleInputChange(setMood, e.target.value)}>
                    <option value="Pilihan Terbaik Sesuai Visual Style">★ Pilihan Terbaik Sesuai Visual Style</option>
                    {moods.filter(m => m !== "Pilihan Terbaik Sesuai Visual Style").map(m => <option key={m} value={m}>{m}</option>)}
                </RetroSelect>
            </RetroCard>
            <RetroCard className="md:col-span-2" noHover>
                <div className="flex items-center gap-2 font-black text-sm uppercase mb-3 border-b-4 border-black pb-2 w-fit"><Layout className="w-5 h-5" /> {t.aspectRatio}</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-1">
                        <RetroSelect value={aspectRatio} onChange={(e) => handleInputChange(setAspectRatio, e.target.value)}>
                            <option value="4:5 (IG Portrait)">Instagram Portrait (4:5)</option>
                            <option value="1:1 (Square)">Instagram Square (1:1)</option>
                            <option value="Custom">Custom (Atur Sendiri)</option>
                        </RetroSelect>
                    </div>
                    {aspectRatio === "Custom" && (
                        <div className="md:col-span-2 grid grid-cols-3 gap-2 animate-in fade-in slide-in-from-left-2">
                            <div><label className="text-[10px] font-black font-mono mb-1 block uppercase">{t.width}</label><RetroInput type="number" placeholder="W" value={customDimensions.w} onChange={(e) => setCustomDimensions({...customDimensions, w: e.target.value})} className="py-2"/></div>
                            <div><label className="text-[10px] font-black font-mono mb-1 block uppercase">{t.height}</label><RetroInput type="number" placeholder="H" value={customDimensions.h} onChange={(e) => setCustomDimensions({...customDimensions, h: e.target.value})} className="py-2"/></div>
                            <div><label className="text-[10px] font-black font-mono mb-1 block uppercase">{t.unit}</label><RetroSelect value={customDimensions.unit} onChange={(e) => setCustomDimensions({...customDimensions, unit: e.target.value})} className="py-2"><option value="cm">cm</option><option value="px">px</option><option value="inch">inch</option></RetroSelect></div>
                        </div>
                    )}
                </div>
            </RetroCard>
        </div>
      </>
  );

  const renderAudienceSelector = () => (
      <div>
          <label className="text-xs font-black font-mono mb-1 block uppercase">{t.targetAudience}</label>
          <RetroSelect value={targetAudience} onChange={(e) => { handleInputChange(setTargetAudience, e.target.value); if (e.target.value !== "Custom (Tulis Sendiri)") handleCustomInputChange('customTargetAudience', ""); }}>
              {audienceOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
          </RetroSelect>
          {targetAudience === "Custom (Tulis Sendiri)" && <div className="mt-2 animate-in slide-in-from-top-2 fade-in"><RetroInput placeholder="Tulis target audiens spesifik..." value={customInputs.customTargetAudience || ''} onChange={(e) => handleCustomInputChange('customTargetAudience', e.target.value)} /></div>}
      </div>
  );

  const renderContentBlueprint = (isValid: boolean) => (
      <div className="md:col-span-2 mt-4 pt-4 border-t-4 border-black border-dashed">
        <div className="flex justify-between items-center mb-4">
            <div className="font-black text-sm uppercase flex items-center gap-2"><ListChecks className="w-5 h-5" /> {t.needInspiration}</div>
            <RetroButton onClick={generateContentBlueprint} disabled={isGeneratingIdea || !isValid} variant="accent" className="text-xs py-2 w-full sm:w-auto">
                {isGeneratingIdea ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />} {contentBlueprint ? t.btnBlueprintFilled : t.btnBlueprintEmpty}
            </RetroButton>
        </div>
        {contentBlueprint && (
            <div className="bg-white border-4 border-black p-4 shadow-[6px_6px_0px_0px_#000] animate-in slide-in-from-bottom-2">
                <div className="border-b-4 border-black pb-2 mb-4 flex items-center justify-between"><span className="font-black uppercase text-xs tracking-wider flex items-center gap-1"><Pencil className="w-4 h-4"/> EDIT KONTEN</span></div>
                <div className="space-y-6 font-mono text-xs">
                    {/* HEADLINE BLOCK */}
                    <div>
                        <div className="font-black bg-[#FFD600] px-2 py-1 mb-1 uppercase w-full border-2 border-transparent">1. JUDUL UTAMA (HEADLINE)</div>
                        <input className="w-full border-4 border-black focus:outline-none focus:bg-[#FFF9C4] font-bold text-sm bg-white p-3 shadow-sm" value={contentBlueprint.headline} onChange={(e) => handleBlueprintChange('headline', e.target.value)}/>
                    </div>

                    {/* SUBHEADLINE BLOCK */}
                    <div>
                        <div className="border-t-2 border-dashed border-gray-300 mb-4"></div>
                        <div className="font-black bg-[#FFAB00] px-2 py-1 mb-1 uppercase w-full border-2 border-transparent">2. SUB-JUDUL (SUBHEADLINE)</div>
                        <input className="w-full border-4 border-black focus:outline-none focus:bg-[#FFF9C4] font-bold text-sm bg-white p-3 shadow-sm" value={contentBlueprint.subheadline || ""} onChange={(e) => handleBlueprintChange('subheadline', e.target.value)} placeholder="Subjudul atau Pancingan..."/>
                    </div>
                    
                    {/* CONTENT SLIDES BLOCK */}
                    <div>
                        <div className="border-t-2 border-dashed border-gray-300 mb-4"></div>
                        <div className="font-black bg-[#00E676] px-2 py-1 mb-1 uppercase w-full border-2 border-transparent">3. ISI CAROUSEL (POINT & PENJELASAN)</div>
                        <p className="text-[10px] text-gray-500 mb-1 italic">*Pastikan setiap poin punya penjelasan agar slide tidak kosong.</p>
                        <textarea className="w-full border-4 border-black focus:outline-none focus:bg-[#FFF9C4] p-3 bg-white h-48 resize-none font-bold font-mono text-sm leading-relaxed shadow-sm" value={contentBlueprint.content_slides || contentBlueprint.bodyCopy} onChange={(e) => handleBlueprintChange('content_slides', e.target.value)}/>
                    </div>

                    {/* CTA BLOCK */}
                    <div>
                        <div className="border-t-2 border-dashed border-gray-300 mb-4"></div>
                        <div className="font-black bg-[#2979FF] text-white px-2 py-1 mb-1 uppercase w-full border-2 border-transparent">4. TEXT CTA (SLIDE TERAKHIR)</div>
                        <input className="w-full border-4 border-black focus:outline-none focus:bg-[#FFF9C4] font-bold text-sm bg-white p-3 shadow-sm" value={contentBlueprint.cta_text || ""} onChange={(e) => handleBlueprintChange('cta_text', e.target.value)} placeholder="Contoh: Save postingan ini!"/>
                    </div>

                    {/* VISUAL DESC BLOCK */}
                    <div>
                        <div className="border-t-2 border-dashed border-gray-300 mb-4"></div>
                        <div className="font-black bg-[#651FFF] text-white px-2 py-1 mb-1 uppercase w-full border-2 border-transparent">5. DESKRIPSI VISUAL (AI PROMPT)</div>
                        <textarea className="w-full border-4 border-black focus:outline-none focus:bg-[#FFF9C4] p-3 bg-white h-24 resize-none opacity-80 font-bold font-mono text-xs shadow-sm" value={contentBlueprint.visualDesc} onChange={(e) => handleBlueprintChange('visualDesc', e.target.value)}/>
                    </div>
                </div>
            </div>
        )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#E0E0E0] text-black font-sans pb-20 pt-4 px-4 selection:bg-[#FF3D00] selection:text-white">
      <div className="max-w-4xl mx-auto bg-[#F5F5F5] border-8 border-black shadow-[12px_12px_0px_0px_#000] min-h-[90vh] flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-white border-b-8 border-black shadow-md">
            <div className="h-2 bg-black w-full flex">
                <div className="h-full w-1/4 bg-[#FF3D00]"></div>
                <div className="h-full w-1/4 bg-[#00E676]"></div>
                <div className="h-full w-1/4 bg-[#2979FF]"></div>
                <div className="h-full w-1/4 bg-[#FFD600]"></div>
            </div>

            <div className="flex flex-col md:flex-row">
                <div className="flex items-center p-3 border-b-4 md:border-b-0 md:border-r-4 border-black bg-[#FFD600] w-full md:w-auto shrink-0 justify-between md:justify-start">
                    <div className="flex items-center gap-3">
                        <div onClick={handleHome} className="bg-black text-white p-2 border-2 border-white shadow-[2px_2px_0px_0px_rgba(0,0,0,0.2)] cursor-pointer hover:rotate-12 transition-transform">
                            <GalleryHorizontalEnd className="w-6 h-6" />
                        </div>
                        <div className="leading-none flex flex-col">
                            <h1 onClick={handleHome} className="font-black text-2xl tracking-tighter cursor-pointer hover:underline decoration-4" style={{fontFamily: "'Anton', sans-serif"}}>
                                HYPE CAROUSEL
                            </h1>
                            <span className="text-[10px] font-bold font-mono tracking-widest bg-white inline-block px-1 border border-black w-fit">MAKER_V1</span>
                        </div>
                    </div>
                </div>

                <div className="hidden md:flex flex-1 items-center bg-white overflow-hidden relative border-r-4 border-black">
                    <div className="absolute inset-0 flex items-center whitespace-nowrap animate-marquee opacity-20 font-black text-4xl text-gray-400 select-none pointer-events-none" style={{fontFamily: "'Anton', sans-serif"}}>
                        VIRAL CONTENT • INSTANT DESIGN • AI POWERED • BRUTALIST STYLE • VIRAL CONTENT • INSTANT DESIGN • AI POWERED • BRUTALIST STYLE •
                    </div>
                    <div className="relative z-10 px-6 w-full">
                        <p className="text-xs font-bold font-mono text-center text-gray-500 uppercase tracking-[0.3em] bg-white/80 backdrop-blur-sm py-1 border-y-2 border-gray-100">{t.subtitle}</p>
                    </div>
                </div>

                <div className="flex items-center p-3 gap-2 justify-end bg-white">
                    {(appMode) && (
                        <div className="flex gap-1">
                            <button onClick={loadBrandKit} className="p-2 border-2 border-black bg-white hover:bg-[#2979FF] hover:text-white transition-all shadow-[2px_2px_0px_0px_#000]" title={t.loadAssets}><DownloadCloud className="w-4 h-4"/></button>
                            <button onClick={saveBrandKit} disabled={saveStatus === "saved"} className={`p-2 border-2 border-black transition-all shadow-[2px_2px_0px_0px_#000] ${saveStatus === "saved" ? "bg-[#00E676]" : "bg-white hover:bg-[#00E676]"}`} title={t.saveAssets}>{saveStatus === "saved" ? <Check className="w-4 h-4"/> : <Save className="w-4 h-4"/>}</button>
                            {(logoImages.length > 0 || contactInfo) && <button onClick={clearBrandKit} className="p-2 border-2 border-black bg-white hover:bg-[#FF3D00] hover:text-white transition-all shadow-[2px_2px_0px_0px_#000]" title={t.clearAssets}><Trash2 className="w-4 h-4"/></button>}
                        </div>
                    )}
                    <div className="h-6 w-[2px] bg-gray-300 mx-1"></div>
                    <div className="flex border-2 border-black bg-white shadow-[2px_2px_0px_0px_#000]">
                        <button onClick={() => setUiLanguage('id')} className={`px-2 py-1 text-[10px] font-black transition-colors ${uiLanguage === 'id' ? 'bg-[#FF3D00] text-white' : 'hover:bg-gray-200'}`}>ID</button>
                        <div className="w-[2px] bg-black"></div>
                        <button onClick={() => setUiLanguage('en')} className={`px-2 py-1 text-[10px] font-black transition-colors ${uiLanguage === 'en' ? 'bg-[#2979FF] text-white' : 'hover:bg-gray-200'}`}>EN</button>
                    </div>
                    {appMode && <button onClick={handleHome} className="border-2 border-black p-1.5 hover:bg-[#FF3D00] hover:text-white transition-all shadow-[2px_2px_0px_0px_#000] ml-1" title={t.reset}><Home className="w-4 h-4" /></button>}
                </div>
            </div>
        </header>

        <main className="p-8 flex-1 bg-[#F0F0F0]">
            {saveStatus === "saved" && <div className="fixed top-28 left-1/2 -translate-x-1/2 bg-[#00E676] border-4 border-black px-6 py-3 shadow-[6px_6px_0px_0px_#000] z-50 animate-in fade-in slide-in-from-top-2 flex items-center gap-2 font-black font-mono uppercase"><Check className="w-5 h-5"/> {t.assetsSaved}</div>}
            {saveStatus === "loaded" && <div className="fixed top-28 left-1/2 -translate-x-1/2 bg-[#FFD600] border-4 border-black px-6 py-3 shadow-[6px_6px_0px_0px_#000] z-50 animate-in fade-in slide-in-from-top-2 flex items-center gap-2 font-black font-mono uppercase"><Database className="w-5 h-5"/> {t.assetsLoaded}</div>}

            {!appMode ? (
                // Landing Page
                <div className="animate-in fade-in zoom-in duration-500 py-12 relative overflow-hidden">
                    <div className="absolute top-10 left-10 opacity-20 pointer-events-none animate-spin-slow"><Sparkles className="w-24 h-24 text-black" /></div>
                    <div className="absolute bottom-10 right-10 opacity-20 pointer-events-none"><Grid className="w-32 h-32 text-black" /></div>

                    <div className="text-center mb-16 relative z-10">
                        <h2 className="text-6xl md:text-7xl font-black mb-6 uppercase text-black leading-tight" style={{fontFamily: "'Anton', sans-serif", textShadow: '4px 4px 0px #FFD600, 8px 8px 0px #000'}}>{t.startCreating}</h2>
                        <div className="inline-block bg-white border-4 border-black px-6 py-2 shadow-[4px_4px_0px_0px_#000] rotate-2 hover:rotate-0 transition-transform">
                            <p className="font-black font-mono text-xl uppercase tracking-widest text-black">{t.selectWorkflow}</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {['direct', 'wizard', 'remake'].map(mode => (
                            <div key={mode} onClick={() => handleModeSelect(mode)} className={`group cursor-pointer border-4 border-black bg-white p-8 transition-all shadow-[8px_8px_0px_0px_#000] hover:translate-x-1 hover:translate-y-1 hover:shadow-none relative overflow-hidden`}>
                                <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity ${mode==='direct'?'bg-[#FF3D00]':mode==='wizard'?'bg-[#00E676]':'bg-[#651FFF]'}`}></div>
                                {mode==='direct'?<MessageSquare className="w-16 h-16 mb-6 text-[#FF3D00]"/>:mode==='wizard'?<ListChecks className="w-16 h-16 mb-6 text-[#00E676]"/>:<RefreshCw className="w-16 h-16 mb-6 text-[#651FFF]"/>}
                                <h3 className="text-2xl font-black uppercase mb-2">{t[mode+'Mode']}</h3><p className="font-mono text-sm mb-6 font-bold text-gray-500">{t[mode+'Desc']}</p>
                                <span className={`inline-flex items-center font-black border-b-4 border-black pb-1 uppercase ${mode==='direct'?'text-[#FF3D00]':mode==='wizard'?'text-[#00E676]':'text-[#651FFF]'}`}>{mode==='direct'?t.enterNow:mode==='wizard'?t.startWizard:t.startRemake} <ArrowRight className="ml-2 w-5 h-5" /></span>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <>
                    <div className="mb-10 border-4 border-black p-1 bg-white shadow-[6px_6px_0px_0px_#000]"><div className="h-4 bg-[#FFD600] transition-all duration-300" style={{ width: `${((step) / totalSteps) * 100}%` }}></div></div>

                    {/* ... (Previous step render logic omitted for brevity, it stays the same) ... */}
                    {/* Re-including all steps logic to ensure file consistency */}
                    
                    {appMode === 'remake' && step === 1 && (
                         <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                            <h2 className="text-4xl font-black text-center uppercase" style={{fontFamily: "'Anton', sans-serif"}}>{t.remakeUploadTitle}</h2>
                            <p className="text-center font-mono font-bold text-gray-600 mb-4">{t.remakeUploadDesc}</p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <ImageUpload title="Slide Lama / Referensi" imageState={remakeImage} setImageState={setRemakeImage} icon={<ImageIcon className="w-8 h-8" />} browseLabel={t.browse} uploadedLabel={t.uploaded} />
                                <ImageUpload title="Logo Baru (Ops)" imageState={logoImages} setImageState={setLogoImages} icon={<div className="font-bold text-xl">L</div>} browseLabel={t.browse} uploadedLabel={t.uploaded} />
                                <ImageUpload title="Foto Produk Baru (Ops)" imageState={productImages} setImageState={setProductImages} icon={<ImageIcon className="w-8 h-8" />} browseLabel={t.browse} uploadedLabel={t.uploaded} />
                            </div>
                            <div className="flex justify-center mt-6"><RetroButton onClick={() => { handleAnalyzeRemakePoster(); handleNext(); }} disabled={!remakeImage} variant="primary" className="text-xl px-10">{t.analyzePoster} <Move className="w-5 h-5" /></RetroButton></div>
                        </div>
                    )}

                    {appMode === 'wizard' && step === 1 && (
                         <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                            <h2 className="text-4xl font-black text-center uppercase" style={{fontFamily: "'Anton', sans-serif"}}>{t.wizStep1}</h2>
                            <RetroCard className="md:col-span-2" noHover>
                                <div className="flex items-center justify-between gap-2 font-black mb-3 border-b-4 border-black pb-2">
                                    <div className="flex items-center gap-2"><BrainCircuit className="w-5 h-5" /> 1. TOPIK UTAMA</div>
                                    <div className="flex bg-gray-100 border-2 border-black p-0.5">
                                        <button onClick={() => setCarouselSourceMode('manual')} className={`px-2 py-1 text-[10px] font-bold flex items-center gap-1 uppercase ${carouselSourceMode === 'manual' ? 'bg-black text-white' : 'text-gray-500 hover:text-black'}`}><Pencil className="w-3 h-3" /> {t.sourceManual}</button>
                                        <button onClick={() => setCarouselSourceMode('link')} className={`px-2 py-1 text-[10px] font-bold flex items-center gap-1 uppercase ${carouselSourceMode === 'link' ? 'bg-black text-white' : 'text-gray-500 hover:text-black'}`}><LinkIcon className="w-3 h-3" /> {t.sourceLink}</button>
                                        <button onClick={() => setCarouselSourceMode('product')} className={`px-2 py-1 text-[10px] font-bold flex items-center gap-1 uppercase ${carouselSourceMode === 'product' ? 'bg-black text-white' : 'text-gray-500 hover:text-black'}`}><ShoppingBag className="w-3 h-3" /> {t.sourceProduct}</button>
                                    </div>
                                </div>
                                {carouselSourceMode === 'manual' && (
                                    <>
                                     <div className="flex justify-between items-end mb-1">
                                        <p className="text-xs font-mono text-gray-500 font-bold mb-1">Apa yang mau dibahas?</p>
                                        <button onClick={handleAutoIdea} disabled={isGeneratingAutoIdea} className={`flex items-center gap-1.5 text-[10px] font-black border-2 border-black px-2 py-1 transition-all shadow-[2px_2px_0px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none bg-white hover:bg-yellow-200`}>
                                            {isGeneratingAutoIdea ? <RefreshCw className="w-3 h-3 animate-spin"/> : <Sparkles className="w-3 h-3"/>} {customInputs.carouselTopic?.length > 2 ? t.expandIdeaBtn : t.autoIdeaBtn}
                                        </button>
                                    </div>
                                    <RetroInput placeholder={t.carouselPlaceholder} value={customInputs.carouselTopic || ''} onChange={(e) => handleCustomInputChange('carouselTopic', e.target.value)} className="font-bold text-lg mb-4" />
                                    
                                    {/* STRATEGY & KNOWLEDGE BASE SECTION */}
                                    <div className="mt-4 mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-gray-50 border-2 border-dashed border-gray-400 p-4 rounded-sm">
                                            <div className="flex items-center justify-between mb-2">
                                                <label className="text-[10px] font-black font-mono uppercase text-gray-600 flex items-center gap-1">
                                                    <Target className="w-3 h-3"/> {t.strategyLabel}
                                                </label>
                                            </div>
                                            <RetroSelect value={contentStrategy} onChange={(e) => setContentStrategy(e.target.value)} className="mb-2 text-xs">
                                                {Object.entries(t.strategyOptions).map(([k, v]) => <option key={k} value={k}>{v as string}</option>)}
                                            </RetroSelect>
                                            
                                            <div className="flex items-center gap-2 mt-2">
                                                 <input type="checkbox" id="humanize" checked={humanizeContent} onChange={(e) => setHumanizeContent(e.target.checked)} className="accent-black w-4 h-4"/>
                                                 <label htmlFor="humanize" className="text-[10px] font-bold cursor-pointer flex items-center gap-1"><HeartHandshake className="w-3 h-3"/> {t.humanizeLabel} <span className="font-normal text-gray-500">({t.humanizeDesc})</span></label>
                                            </div>
                                        </div>

                                        <div className="bg-gray-50 border-2 border-dashed border-gray-400 p-4 rounded-sm">
                                            <div className="flex items-center justify-between mb-2">
                                                <label className="text-[10px] font-black font-mono uppercase text-gray-600 flex items-center gap-1">
                                                    <BookOpen className="w-3 h-3"/> {t.knowledgeTitle}
                                                </label>
                                                <div className="flex bg-white border border-black">
                                                    <button onClick={()=>setKnowledgeTab('text')} className={`px-2 py-1 text-[9px] font-bold uppercase ${knowledgeTab==='text'?'bg-black text-white':'text-gray-500 hover:bg-gray-100'}`}>{t.manualTab}</button>
                                                    <button onClick={()=>setKnowledgeTab('file')} className={`px-2 py-1 text-[9px] font-bold uppercase ${knowledgeTab==='file'?'bg-black text-white':'text-gray-500 hover:bg-gray-100'}`}>{t.uploadTab}</button>
                                                </div>
                                            </div>
                                            {knowledgeTab === 'text' ? (
                                                <textarea 
                                                    className="w-full border-2 border-gray-300 p-2 text-xs font-mono focus:outline-none focus:border-black min-h-[60px]" 
                                                    placeholder={t.knowledgePlaceholder}
                                                    value={knowledgeText}
                                                    onChange={(e) => setKnowledgeText(e.target.value)}
                                                />
                                            ) : (
                                                <div className="flex flex-col gap-2">
                                                    <input type="file" accept=".pdf,.txt,.md" onChange={handleKnowledgeUpload} className="text-xs font-mono"/>
                                                    {knowledgeFiles.length > 0 && (
                                                        <div className="flex items-center justify-between bg-yellow-100 p-2 border border-black text-xs font-bold">
                                                            <span className="truncate max-w-[150px]">{knowledgeFiles[0].name}</span>
                                                            <button onClick={()=>setKnowledgeFiles([])} className="text-red-600 hover:underline">{t.removeFile}</button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <RetroButton onClick={() => handleAutoFill()} disabled={isAutoFilling} variant="yellow" className="w-full">{isAutoFilling ? <RefreshCw className="w-5 h-5 animate-spin"/> : <Sparkles className="w-5 h-5 text-black"/>} {t.autoFill}</RetroButton>
                                    </>
                                )}
                                {carouselSourceMode === 'link' && (
                                    <>
                                        <div className="flex gap-2 mb-4">
                                            <RetroInput placeholder="https://..." value={carouselUrl} onChange={(e) => setCarouselUrl(e.target.value)} />
                                            <RetroButton onClick={generateCarouselFromLink} disabled={isAnalyzingCarouselLink} variant="blue">
                                                {isAnalyzingCarouselLink ? <RefreshCw className="w-4 h-4 animate-spin"/> : <span className="text-xs font-bold">{t.analyzeLink}</span>}
                                            </RetroButton>
                                        </div>
                                        <RetroInput placeholder="Topik (Hasil Analisa)" value={customInputs.carouselTopic || ''} onChange={(e) => handleCustomInputChange('carouselTopic', e.target.value)} className="font-bold text-lg mb-4" />
                                    </>
                                )}
                                {carouselSourceMode === 'product' && (
                                     <>
                                        <div className="mb-4">
                                            <ImageUpload title="Foto Produk Utama" imageState={ideaImage} setImageState={setIdeaImage} icon={<ImageIcon className="w-8 h-8" />} browseLabel="PILIH FOTO" uploadedLabel="FOTO SIAP" />
                                        </div>
                                        <RetroButton onClick={generateIdeasFromProduct} disabled={isAnalyzingProduct || !ideaImage} variant="primary" className="w-full mb-4">
                                            {isAnalyzingProduct ? <RefreshCw className="w-5 h-5 animate-spin"/> : <span className="text-xs font-bold">{t.analyzeProduct}</span>}
                                        </RetroButton>
                                        {productIdeas.length > 0 && (
                                            <div className="grid grid-cols-1 gap-2 animate-in slide-in-from-bottom-2 mb-4">
                                                {productIdeas.map((idea, idx) => (
                                                    <button key={idx} onClick={() => { handleCustomInputChange('carouselTopic', idea.value); handleAutoFill(idea.value); }} className="text-left bg-white border-2 border-black p-2 text-xs font-bold hover:bg-[#00E676] hover:text-black transition-colors shadow-[2px_2px_0px_0px_#000]">
                                                        <span className="block font-black text-[10px] uppercase text-gray-500">{idea.label}</span>{idea.value}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        <RetroInput placeholder="Topik Terpilih" value={customInputs.carouselTopic || ''} onChange={(e) => handleCustomInputChange('carouselTopic', e.target.value)} className="font-bold text-lg mb-4" />
                                     </>
                                )}
                            </RetroCard>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <RetroCard noHover>
                                    <div className="flex items-center gap-2 font-black mb-3 border-b-4 border-black pb-2"><User className="w-5 h-5" /> {t.targetAudience}</div>
                                    {renderAudienceSelector()}
                                </RetroCard>
                                <RetroCard noHover>
                                    <div className="flex items-center gap-2 font-black mb-3 border-b-4 border-black pb-2"><Languages className="w-5 h-5" /> 3. {t.posterLang}</div>
                                    <RetroSelect value={posterLanguage} onChange={(e) => handleInputChange(setPosterLanguage, e.target.value)}>
                                        {languageOptions.map(l => <option key={l} value={l}>{l}</option>)}
                                    </RetroSelect>
                                </RetroCard>
                            </div>
                            <RetroCard noHover>
                                <div className="flex items-center gap-2 font-black mb-3 border-b-4 border-black pb-2"><Layers className="w-5 h-5" /> 4. {t.carouselSlideCount}</div>
                                <RetroSelect value={carouselSlideCount} onChange={(e) => setCarouselSlideCount(e.target.value)}>
                                    <option value="Pilihan Terbaik Sesuai Topik (Auto)">Pilihan Terbaik Sesuai Topik (Auto)</option>
                                    {[3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n} value={n}>{n} Slide</option>)}
                                </RetroSelect>
                                {contentStrategy === 'vortex' && <p className="text-[10px] font-bold text-red-600 mt-2">*V.O.R.T.E.X Strategy requires 8 Slides for maximum retention.</p>}
                            </RetroCard>
                         </div>
                    )}
                    
                    {(step === 2 || (appMode === 'direct' && step === 2)) && (
                         <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                            <h2 className="text-4xl font-black text-center uppercase" style={{fontFamily: "'Anton', sans-serif"}}>{t.wizStep2}</h2>
                            {renderVisualSettings()}
                            <div className="grid grid-cols-1 gap-4">
                                <ImageUpload title="Punya Contoh Desain? (Opsional)" imageState={referenceImage} setImageState={setReferenceImage} onUpload={handleReferenceUpload} icon={<Layout className="w-6 h-6" />} browseLabel={t.browse} uploadedLabel={t.uploaded} />
                            </div>
                        </div>
                    )}
                    
                    {step === 3 && appMode !== 'direct' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                             <h2 className="text-4xl font-black text-center uppercase" style={{fontFamily: "'Anton', sans-serif"}}>{t.wizStep3}</h2>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <ImageUpload title="Foto Produk/Subjek (Opsional)" imageState={productImages} setImageState={setProductImages} icon={<ImageIcon className="w-6 h-6" />} browseLabel={t.browse} uploadedLabel={t.uploaded} maxImages={5} />
                                <ImageUpload title="Logo Brand (Opsional)" imageState={logoImages} setImageState={setLogoImages} icon={<Fingerprint className="w-6 h-6" />} browseLabel={t.browse} uploadedLabel={t.uploaded} maxImages={5} />
                            </div>
                             <RetroCard noHover>
                                <div className="flex items-center gap-2 font-black mb-3 border-b-4 border-black pb-2"><User className="w-5 h-5" /> {t.talent}</div>
                                
                                <div className="flex bg-gray-100 border-2 border-black p-1 mb-4">
                                    <button onClick={() => setTalentMode('select')} className={`flex-1 py-1.5 text-[10px] font-black uppercase flex items-center justify-center gap-1 ${talentMode === 'select' ? 'bg-black text-white' : 'text-gray-500 hover:text-black'}`}><User className="w-3 h-3"/> {t.talentSelectMode}</button>
                                    <div className="w-[2px] bg-black"></div>
                                    <button onClick={() => setTalentMode('upload')} className={`flex-1 py-1.5 text-[10px] font-black uppercase flex items-center justify-center gap-1 ${talentMode === 'upload' ? 'bg-black text-white' : 'text-gray-500 hover:text-black'}`}><Camera className="w-3 h-3"/> {t.talentUploadMode}</button>
                                </div>

                                {talentMode === 'select' ? (
                                    <>
                                        <RetroSelect value={talentType} onChange={(e) => { handleInputChange(setTalentType, e.target.value); if (e.target.value !== "Custom (Tulis Sendiri)") handleCustomInputChange('customTalent', ""); }}>
                                            {talentOptions.map(t => <option key={t} value={t}>{t}</option>)}
                                        </RetroSelect>
                                        {talentType === "Custom (Tulis Sendiri)" && <div className="mt-2 animate-in slide-in-from-top-2 fade-in"><RetroInput placeholder="Deskripsikan model..." value={customInputs.customTalent || ''} onChange={(e) => handleCustomInputChange('customTalent', e.target.value)} /></div>}
                                    </>
                                ) : (
                                    <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2">
                                        <ImageUpload title={t.talentUploadLabel} imageState={talentImage} setImageState={setTalentImage} icon={<User className="w-6 h-6" />} browseLabel="UPLOAD FOTO" uploadedLabel="FOTO SIAP" />
                                        <div>
                                            <label className="text-[10px] font-black font-mono mb-1 block uppercase text-gray-500">{t.talentDescLabel}</label>
                                            <RetroInput 
                                                placeholder={t.talentDescPlaceholder} 
                                                value={talentDescription} 
                                                onChange={(e) => setTalentDescription(e.target.value)} 
                                            />
                                        </div>
                                    </div>
                                )}

                                <div className="mt-4 pt-4 border-t-2 border-dashed border-gray-300">
                                    <label className="flex items-center gap-2 cursor-pointer bg-white border-2 border-black px-2 py-2 hover:bg-gray-100 shadow-[2px_2px_0px_0px_#000] active:translate-y-[1px] active:shadow-none transition-all w-fit">
                                        <input type="checkbox" checked={carouselFaceless} onChange={(e) => setCarouselFaceless(e.target.checked)} className="accent-black w-4 h-4"/>
                                        <span className="text-[10px] font-black flex items-center gap-1"><Smile className="w-3 h-3"/> {t.facelessLabel}</span>
                                    </label>
                                </div>
                            </RetroCard>
                            <RetroCard noHover>
                                <div className="flex items-center gap-2 font-black mb-3 border-b-4 border-black pb-2"><MessageSquarePlus className="w-5 h-5" /> Info & Kontak</div>
                                <div className="space-y-4">
                                    <div><label className="text-xs font-black font-mono mb-1 block uppercase">{t.contactInfo}</label><RetroInput placeholder="Contoh: @akunIG, Logo di kanan bawah" value={contactInfo} onChange={(e) => handleInputChange(setContactInfo, e.target.value)} /></div>
                                    <div>
                                        <label className="text-xs font-black font-mono mb-1 block uppercase">{t.ctaLabel}</label>
                                        <RetroSelect value={selectedCTA} onChange={(e) => setSelectedCTA(e.target.value)}>
                                            {Object.entries(t.ctaOptions).map(([key, label]) => (<option key={key} value={key}>{label}</option>))}
                                        </RetroSelect>
                                        {selectedCTA === 'custom' && <div className="mt-2 animate-in slide-in-from-top-2 fade-in"><RetroInput placeholder="Tulis aksi penutup kamu..." value={customInputs.customCTA || ''} onChange={(e) => handleCustomInputChange('customCTA', e.target.value)} /></div>}
                                    </div>
                                    <div><label className="text-xs font-black font-mono mb-1 block uppercase">{t.additionalInstructions}</label><RetroInput placeholder={t.instructionsPlaceholder} value={customInputs.additionalInstructions || ''} onChange={(e) => handleCustomInputChange('additionalInstructions', e.target.value)} /></div>
                                </div>
                            </RetroCard>
                            {renderContentBlueprint(!!customInputs.carouselTopic)}
                        </div>
                    )}
                    
                    {appMode === 'direct' && step === 1 && (
                         <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                            <h2 className="text-4xl font-black text-center uppercase" style={{fontFamily: "'Anton', sans-serif"}}>AI CHAT ROOM</h2>
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <div className="lg:col-span-2 flex flex-col h-[600px] border-4 border-black bg-white shadow-[8px_8px_0px_0px_#000]">
                                    <div className="flex items-center gap-2 p-4 border-b-4 border-black bg-[#FFD600]"><Bot className="w-6 h-6 text-black" /><span className="font-black text-lg uppercase">HYPE BOT</span></div>
                                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                                        {chatMessages.map((msg, idx) => (
                                            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                <div className={`max-w-[85%] p-3 border-2 border-black font-mono text-sm font-bold shadow-[2px_2px_0px_0px_#000] ${msg.role === 'user' ? 'bg-[#FF3D00] text-white' : 'bg-white text-black'}`}>
                                                    <FormattedText text={msg.text} isUser={msg.role === 'user'} />
                                                </div>
                                            </div>
                                        ))}
                                        {isChatting && <div className="flex justify-start"><div className="bg-gray-200 p-2 border-2 border-black animate-pulse"><span className="font-black text-xs">AI TYPING...</span></div></div>}
                                        <div ref={chatEndRef} />
                                    </div>
                                    <div className="p-4 border-t-4 border-black bg-white flex gap-2 items-start">
                                        <textarea 
                                            value={chatInput} 
                                            onChange={(e) => setChatInput(e.target.value)} 
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleSendMessage();
                                                }
                                            }}
                                            placeholder="Tulis ide di sini... (Shift+Enter untuk baris baru)" 
                                            className="flex-1 bg-gray-100 border-2 border-black p-2 font-bold focus:outline-none focus:bg-white resize-none h-20"
                                        />
                                        <button onClick={handleSendMessage} disabled={isChatting} className="bg-black text-white p-2 border-2 border-black hover:bg-gray-800 transition-all h-10 w-10 flex items-center justify-center"><Send className="w-5 h-5" /></button>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div className="bg-white border-4 border-black p-0 shadow-[4px_4px_0px_0px_#000]">
                                        <div className="p-3 border-b-4 border-black bg-gray-100"><h3 className="font-black uppercase flex items-center gap-2 text-sm"><Lightbulb className="w-4 h-4"/> Sumber Konteks</h3></div>
                                        <div className="p-3">
                                            <div className="flex border-2 border-black mb-3">
                                                <button onClick={() => setCarouselSourceMode('manual')} className={`flex-1 py-1.5 text-[10px] font-black uppercase ${carouselSourceMode === 'manual' ? 'bg-black text-white' : 'bg-white hover:bg-gray-200'}`}>Manual</button>
                                                <div className="w-[2px] bg-black"></div>
                                                <button onClick={() => setCarouselSourceMode('link')} className={`flex-1 py-1.5 text-[10px] font-black uppercase ${carouselSourceMode === 'link' ? 'bg-black text-white' : 'bg-white hover:bg-gray-200'}`}>Link</button>
                                                <div className="w-[2px] bg-black"></div>
                                                <button onClick={() => setCarouselSourceMode('product')} className={`flex-1 py-1.5 text-[10px] font-black uppercase ${carouselSourceMode === 'product' ? 'bg-black text-white' : 'bg-white hover:bg-gray-200'}`}>Produk</button>
                                            </div>

                                            {carouselSourceMode === 'manual' && (
                                                <p className="text-xs font-mono text-gray-500 font-bold text-center py-2">Mode bebas! Chat langsung aja buat brainstorming ide liar kamu.</p>
                                            )}

                                            {carouselSourceMode === 'link' && (
                                                <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                                                    <input type="text" placeholder="https://..." value={carouselUrl} onChange={(e) => setCarouselUrl(e.target.value)} className="w-full border-2 border-black p-2 text-xs font-bold" />
                                                    <RetroButton onClick={handleAnalyzeLinkForChat} disabled={isAnalyzingCarouselLink} variant="blue" className="w-full py-2 text-xs">
                                                        {isAnalyzingCarouselLink ? <RefreshCw className="w-3 h-3 animate-spin"/> : "BACA LINK & MASUKKAN CHAT"}
                                                    </RetroButton>
                                                </div>
                                            )}

                                             {carouselSourceMode === 'product' && (
                                                <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                                                    <ImageUpload title="Foto Produk" imageState={ideaImage} setImageState={setIdeaImage} icon={<ImageIcon className="w-5 h-5" />} browseLabel="UPLOAD" uploadedLabel="SIAP" />
                                                    <RetroButton onClick={handleAnalyzeProductForChat} disabled={isAnalyzingProduct || !ideaImage} variant="primary" className="w-full py-2 text-xs">
                                                        {isAnalyzingProduct ? <RefreshCw className="w-3 h-3 animate-spin"/> : "CARI IDE DARI FOTO"}
                                                    </RetroButton>
                                                    {productIdeas.length > 0 && (
                                                        <div className="mt-2 space-y-1 max-h-40 overflow-y-auto border-t-2 border-black border-dashed pt-2">
                                                            {productIdeas.map((idea, idx) => (
                                                                <button key={idx} onClick={() => handleSelectProductIdeaChat(idea)} className="w-full text-left bg-yellow-100 border-2 border-black p-2 text-[10px] font-bold hover:bg-yellow-300 transition-colors">
                                                                    <span className="block font-black text-[9px] uppercase text-gray-500">{idea.label}</span>
                                                                    {idea.value}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="bg-[#E0F7FA] border-4 border-black p-4 shadow-[4px_4px_0px_0px_#000]">
                                        <h3 className="font-black uppercase mb-2 flex items-center gap-2 text-sm"><Upload className="w-4 h-4"/> Aset Visual Final</h3>
                                        <p className="text-[10px] font-mono mb-2 font-bold text-gray-600">Upload di sini biar nanti pas generate prompt, gambarnya ikutan diproses.</p>
                                        <div className="space-y-3">
                                            <ImageUpload title="Foto Produk (Wajib Ada)" imageState={productImages} setImageState={setProductImages} icon={<ImageIcon className="w-5 h-5" />} browseLabel="BROWSE" uploadedLabel="OK" maxImages={3} />
                                            <ImageUpload title="Logo Brand (Opsional)" imageState={logoImages} setImageState={setLogoImages} icon={<div className="font-bold">L</div>} browseLabel="BROWSE" uploadedLabel="OK" maxImages={1} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                         </div>
                    )}


                    {step === totalSteps && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
                            <div className="bg-[#FF3D00] text-white p-8 border-4 border-black text-center shadow-[12px_12px_0px_0px_#000]"><h2 className="text-5xl font-black uppercase mb-2" style={{fontFamily: "'Anton', sans-serif"}}>{t.promptGenerated}</h2><p className="font-mono font-bold text-lg uppercase tracking-wider">{t.readyToUse}</p></div>
                            <div className="border-4 border-black bg-white shadow-[12px_12px_0px_0px_#000]">
                                <div className="border-b-4 border-black p-4 flex justify-between items-center bg-[#F5F5F5]"><span className="font-black font-mono uppercase flex items-center gap-2 text-lg"><Sparkles className="w-6 h-6 text-[#FFD600]"/> {t.magicPrompt}</span><button onClick={() => copyToClipboard()} className={`px-6 py-2 border-4 border-black text-sm font-black uppercase transition-all shadow-[4px_4px_0px_0px_#000] hover:translate-x-1 hover:translate-y-1 hover:shadow-none ${copySuccess ? "bg-[#00E676] text-black" : "bg-white hover:bg-gray-100"}`}>{copySuccess ? t.copied : t.copyText}</button></div>
                                <div className="p-6 bg-white">
                                    <div className="font-mono text-sm md:text-base font-bold leading-relaxed whitespace-pre-wrap h-64 overflow-y-auto p-4 border-4 border-black bg-[#F9F9F9]">{generatedPrompt}</div>
                                    
                                    {/* SLIDE BY SLIDE COPY SECTION */}
                                    {generatedPrompt && (
                                        <div className="mt-6 border-t-4 border-black border-dashed pt-6">
                                            <h3 className="font-black text-lg uppercase mb-4 flex items-center gap-2"><Scissors className="w-5 h-5"/> COPY PER SLIDE</h3>
                                            <div className="grid grid-cols-1 gap-4">
                                                {generatedPrompt.split('---').map((slidePrompt, idx) => {
                                                    const cleanPrompt = slidePrompt.trim();
                                                    if (!cleanPrompt) return null;
                                                    return (
                                                        <div key={idx} className="bg-white border-4 border-black p-4 shadow-[4px_4px_0px_0px_#000] group hover:bg-[#FFF9C4] transition-colors">
                                                            <div className="flex justify-between items-center mb-2 border-b-2 border-black pb-2">
                                                                <span className="font-black bg-black text-white px-2 py-1 text-xs">SLIDE {idx + 1}</span>
                                                                <button 
                                                                    onClick={() => copyToClipboard(cleanPrompt)} 
                                                                    className="flex items-center gap-1 text-[10px] font-black border-2 border-black px-2 py-1 bg-white hover:bg-[#00E676] transition-all shadow-[2px_2px_0px_0px_#000] active:translate-y-[1px] active:shadow-none"
                                                                >
                                                                    <Copy className="w-3 h-3"/> COPY
                                                                </button>
                                                            </div>
                                                            <p className="font-mono text-xs line-clamp-3 text-gray-600 font-bold">{cleanPrompt}</p>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                
                                <div className="p-4 bg-[#E0F7FA] border-t-4 border-black border-dashed">
                                    <h4 className="font-black text-lg uppercase mb-3 flex items-center gap-2"><MessageSquarePlus className="w-6 h-6 text-black" /> SOCIAL MEDIA CAPTIONS</h4>
                                    {!captions ? (
                                        <div className="text-center py-6">
                                            <p className="font-bold font-mono text-sm mb-4">Butuh caption buat posting? Biar AI yang bikinin!</p>
                                            <RetroButton onClick={generateCaptions} disabled={isGeneratingCaptions} variant="secondary" className="mx-auto">
                                                {isGeneratingCaptions ? <RefreshCw className="w-5 h-5 animate-spin"/> : <FileText className="w-5 h-5"/>} {t.genCaptionBtn}
                                            </RetroButton>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <p className="font-black uppercase text-sm mb-2">{t.captionsReady}</p>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {Object.entries(captions).map(([key, val]) => (
                                                    <div key={key} className="bg-white border-2 border-black p-3 shadow-[2px_2px_0px_0px_#000]">
                                                        <div className="flex justify-between items-center mb-2 border-b-2 border-dashed border-gray-300 pb-1">
                                                            <span className="font-black text-xs uppercase bg-black text-white px-2 py-0.5">{key.replace(/_/g, ' ')}</span>
                                                            <button onClick={() => copyToClipboard(val as string)} className="text-[10px] font-bold hover:text-[#00E676] flex items-center gap-1"><Copy className="w-3 h-3"/> COPY</button>
                                                        </div>
                                                        <p className="text-xs font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">{val}</p>
                                                    </div>
                                                ))}
                                            </div>
                                            <RetroButton onClick={generateCaptions} variant="yellow" className="w-full mt-4 text-xs py-2"><RefreshCw className="w-4 h-4"/> RE-GENERATE CAPTIONS</RetroButton>
                                        </div>
                                    )}
                                </div>
                                
                                <div className="p-4 border-t-4 border-black flex justify-between items-center bg-[#F5F5F5]">
                                    <span className="text-xs font-black text-gray-500 uppercase tracking-widest">{t.actions}</span>
                                    <div className="flex gap-4"><RetroButton onClick={generateImagePreview} disabled={isGeneratingImage} className="text-sm py-2" variant="secondary">{isGeneratingImage ? <RefreshCw className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />} {t.previewHere}</RetroButton><RetroButton onClick={openGemini} variant="blue" className="text-sm py-2"><ExternalLink className="w-5 h-5" /> {t.useInGemini}</RetroButton></div>
                                </div>
                            </div>
                            {generatedImage && (
                                <div className="border-4 border-black bg-white p-4 shadow-[12px_12px_0px_0px_#000] animate-in zoom-in duration-300">
                                    <div className="border-b-4 border-black pb-2 mb-4 flex justify-between items-center"><span className="font-black uppercase text-lg">{t.outputPreview}</span><a href={generatedImage} download="poster.png" className="text-sm font-bold underline hover:text-[#FF3D00] uppercase">{t.downloadPng}</a></div>
                                    <div className="relative flex justify-center items-center bg-[#E0E0E0] border-4 border-black p-8 overflow-hidden min-h-[400px]">
                                        <div className="relative inline-block w-auto h-auto max-h-[600px]">
                                            <img src={generatedImage} alt="Generated" className="max-h-[600px] w-auto object-contain shadow-[8px_8px_0px_0px_#000] border-4 border-black relative z-0" />
                                            {logoImages.length > 0 && <div className={`absolute z-50 ${getLogoPositionClass()} pointer-events-none transition-all duration-300 flex gap-2 flex-wrap items-center justify-center`} style={{ maxWidth: '80%' }}>{logoImages.map((logo, idx) => <img key={idx} src={logo} className="object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)]" style={{ width: `${logoScale * 80}px`, maxWidth: '200px' }} alt={`Logo ${idx}`} />)}</div>}
                                        </div>
                                    </div>
                                    {logoImages.length > 0 && <div className="mt-4 p-4 bg-[#FFF9C4] border-4 border-black flex items-center justify-between gap-4 flex-wrap shadow-[4px_4px_0px_0px_#000]">
                                            <div className="flex items-center gap-2"><span className="text-sm font-black uppercase flex items-center gap-1"><Move className="w-4 h-4"/> {t.moveLogo}</span><div className="flex gap-1"><button onClick={() => setLogoPosition('top-left')} className={`p-2 border-2 border-black text-xs font-bold ${logoPosition === 'top-left' ? 'bg-black text-white' : 'bg-white hover:bg-gray-200'}`}>TL</button><button onClick={() => setLogoPosition('top-right')} className={`p-2 border-2 border-black text-xs font-bold ${logoPosition === 'top-right' ? 'bg-black text-white' : 'bg-white hover:bg-gray-200'}`}>TR</button><button onClick={() => setLogoPosition('bottom-left')} className={`p-2 border-2 border-black text-xs font-bold ${logoPosition === 'bottom-left' ? 'bg-black text-white' : 'bg-white hover:bg-gray-200'}`}>BL</button><button onClick={() => setLogoPosition('bottom-right')} className={`p-2 border-2 border-black text-xs font-bold ${logoPosition === 'bottom-right' ? 'bg-black text-white' : 'bg-white hover:bg-gray-200'}`}>BR</button></div></div>
                                            <div className="flex items-center gap-2"><span className="text-sm font-black uppercase flex items-center gap-1"><Maximize className="w-4 h-4"/> {t.logoSize}</span><input type="range" min="0.5" max="3" step="0.1" value={logoScale} onChange={(e) => setLogoScale(parseFloat(e.target.value))} className="w-32 h-4 bg-black rounded-none appearance-none cursor-pointer border-2 border-black" /></div>
                                        </div>}
                                </div>
                            )}
                        </div>
                    )}
                    <div className="mt-16 pt-8 border-t-8 border-black flex justify-between items-center">
                        <div className="flex gap-4">
                            {step > 1 && (
                                <RetroButton onClick={handleBack} variant="yellow">
                                    <ArrowLeft className="w-5 h-5" /> {t.back}
                                </RetroButton>
                            )}
                            <RetroButton onClick={handleHome} variant="yellow">
                                {t.reset}
                            </RetroButton>
                        </div>
                        {step < totalSteps && (
                            <RetroButton 
                                onClick={step === (totalSteps - 1) ? generatePromptText : handleNext} 
                                disabled={isNextButtonDisabled()} 
                                variant="primary" 
                                className="text-lg px-8 py-4"
                            >
                                {step === (totalSteps - 1) ? (isGeneratingText ? t.brewing : t.generatePrompt) : t.nextStep} 
                                {!isGeneratingText && <ArrowRight className="w-6 h-6" />}
                            </RetroButton>
                        )}
                    </div>
                    {error && <div className="mt-8 border-4 border-black bg-[#FF3D00] text-white font-black uppercase p-6 text-center shadow-[8px_8px_0px_0px_#000] text-xl">ERROR: {error}</div>}
                </>
            )}
        </main>
        {/* Footer */}
        <footer className="border-t-8 border-black bg-white p-12 text-center">
            <div className="mb-8"><p className="font-black text-sm uppercase tracking-widest mb-4 flex items-center justify-center gap-2"><Zap className="w-5 h-5 text-[#FFD600]" /> Online Support & Informasi Affiliator (WhatsApp)</p><a href="https://wa.me/6285155435939" target="_blank" rel="noreferrer" className="inline-block bg-[#00E676] text-black border-4 border-black px-8 py-3 text-2xl font-black shadow-[6px_6px_0px_0px_#000] hover:translate-y-1 hover:translate-x-1 hover:shadow-none transition-all mb-4">0851-5543-5939</a><div className="flex flex-col items-center gap-2 mt-4"><div className="text-xs font-black uppercase flex gap-4 tracking-widest"><span>instagram</span> <span>|</span> <span>threads</span> <span>|</span> <span>tiktok</span></div><span className="font-black text-lg bg-black text-white px-4 py-1 mt-2">@hypecreative.id</span></div></div>
            <div className="text-xs font-mono font-bold text-gray-500 border-t-4 border-black border-dashed pt-6 max-w-lg mx-auto leading-relaxed uppercase"><p className="text-black">© 2025 Hype Creative Technology.</p><p className="mt-2 opacity-70">Dilarang merubah dan memodifikasi isi, ataupun membagikan atau menjual kembali tools ini tanpa seijin Hype Creative Technology.</p></div>
        </footer>
      </div>
    </div>
  );
}