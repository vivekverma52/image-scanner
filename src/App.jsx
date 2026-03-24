import { useState, useRef, useCallback, useEffect } from "react";
import {
  Upload, ImageIcon, X, Sun, Moon, Trash2,
  Camera, SwitchCamera
} from "lucide-react";

// ─── Utility ───────────────────────────────────────────────
function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

// ─── shadcn-style primitives ───────────────────────────────
function Button({ children, onClick, variant = "default", size = "default", className = "", disabled = false, ...props }) {
  const base = "inline-flex items-center justify-center rounded-md font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 active:scale-95";
  const variants = {
    default: "bg-primary text-primary-foreground hover:bg-primary/90",
    outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
    ghost: "hover:bg-accent hover:text-accent-foreground",
    destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
    secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  };
  const sizes = {
    default: "h-10 px-4 py-2 text-sm",
    sm: "h-8 rounded-md px-3 text-xs",
    lg: "h-11 rounded-md px-8 text-base",
    icon: "h-10 w-10",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}

function Badge({ children, className = "", variant = "default" }) {
  const variants = {
    default: "bg-primary/10 text-primary",
    secondary: "bg-secondary text-secondary-foreground",
    outline: "border border-border text-foreground",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", variants[variant], className)}>
      {children}
    </span>
  );
}

function Card({ children, className = "" }) {
  return (
    <div className={cn("rounded-xl border border-border bg-card text-card-foreground shadow-sm", className)}>
      {children}
    </div>
  );
}

// ─── Camera Modal ─────────────────────────────────────────
function CameraModal({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [error, setError] = useState(null);
  const [facingMode, setFacingMode] = useState("user");
  const [ready, setReady] = useState(false);

  const startCamera = useCallback(async (mode) => {
    setReady(false);
    setError(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    try {
      let s;
      try {
        s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
      } catch {
        s = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      streamRef.current = s;
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        videoRef.current.onloadedmetadata = () => setReady(true);
      }
    } catch {
      setError("Camera access denied or unavailable on this device.");
    }
  }, []);

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    };
  }, [facingMode, startCamera]);

  const capture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !ready) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      if (blob) {
        const file = new File([blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" });
        if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
        onCapture([file]);
        onClose();
      }
    }, "image/jpeg", 0.92);
  };

  const handleClose = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        className="bg-card rounded-2xl overflow-hidden w-full max-w-lg shadow-2xl animate-fade-up"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-primary" />
            <h3 className="font-semibold text-foreground text-sm" style={{ fontFamily: "'Syne', sans-serif" }}>
              Take a Photo                      
            </h3>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full hover:bg-accent flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative bg-black" style={{ aspectRatio: "16/9" }}>
          {error ? (
            <div className="flex flex-col items-center justify-center h-full text-white text-sm p-6 text-center gap-3">
              <Camera className="w-10 h-10 opacity-40" />
              <p>{error}</p>
            </div>
          ) : (
            <>
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              {!ready && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                  <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                </div>
              )}
            </>
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" />

        <div className="flex items-center gap-3 px-4 py-3">
          <Button
            variant="outline"
            size="icon"
            onClick={(e) => { e.stopPropagation(); setFacingMode(m => m === "environment" ? "user" : "environment"); }}
            title="Flip camera"
            className="shrink-0"
          >
            <SwitchCamera className="w-4 h-4" />
          </Button>
          <Button onClick={capture} disabled={!!error || !ready} className="flex-1">
            <Camera className="w-4 h-4 mr-2" />
            Capture Photo
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Upload Zone ──────────────────────────────────────────
function UploadZone({ onFiles, onCameraOpen }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith("image/"));
    if (files.length) onFiles(files);
  }, [onFiles]);

  const handleChange = (e) => {
    const files = Array.from(e.target.files).filter(f => f.type.startsWith("image/"));
    if (files.length) onFiles(files);
    e.target.value = "";
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "relative rounded-2xl border-2 border-dashed transition-all duration-300",
        "flex flex-col items-center justify-center gap-4 p-8 sm:p-12 md:p-16",
        "select-none",
        dragging
          ? "border-primary bg-primary/5 scale-[1.01]"
          : "border-border hover:border-primary/50 hover:bg-accent/40"
      )}
    >
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleChange} />

      <div className={cn(
        "w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300 bg-primary/10",
        dragging && "animate-bounce-in bg-primary/25"
      )}>
        <Upload className="w-8 h-8 text-primary" />
      </div>

      <div className="text-center">
        <p className="text-lg font-semibold text-foreground" style={{ fontFamily: "'Syne', sans-serif" }}>
          {dragging ? "Drop your images here!" : "Add Images"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Drag & drop files here, or use the buttons below</p>
        <p className="mt-2 text-xs text-muted-foreground/70">PNG, JPG, WEBP, GIF — multiple files allowed</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
        <Button onClick={() => inputRef.current?.click()} className="gap-2 w-full sm:w-auto">
          <Upload className="w-4 h-4" />
          Browse Files
        </Button>
        <Button variant="outline" onClick={onCameraOpen} className="gap-2 w-full sm:w-auto">
          <Camera className="w-4 h-4" />
          Take Photo
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap justify-center">
        {["PNG", "JPG", "WEBP", "GIF"].map(t => (
          <Badge key={t} variant="secondary">{t}</Badge>
        ))}
      </div>
    </div>
  );
}

// ─── Image Card ───────────────────────────────────────────
function ImageCard({ item, onRemove, index }) {
  return (
    <div
      className="image-card animate-fade-up rounded-2xl overflow-hidden border border-border bg-card shadow-sm"
      style={{ animationDelay: `${index * 60}ms`, opacity: 0 }}
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={item.preview}
          alt={item.name}
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
        />
        <button
          onClick={() => onRemove(item.id)}
          className="absolute top-2 left-2 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center transition-all hover:bg-black/80 opacity-70 md:opacity-0 md:hover:opacity-100 focus:opacity-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3">
        <p className="text-sm font-medium text-foreground truncate" title={item.name}>{item.name}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{(item.size / 1024).toFixed(0)} KB</p>
      </div>
    </div>
  );
}

// ─── Stats Bar ────────────────────────────────────────────
function StatsBar({ images }) {
  return (
    <Card className="p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <ImageIcon className="w-5 h-5 text-primary" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Total Images</p>
        <p className="text-lg font-bold text-foreground leading-tight" style={{ fontFamily: "'Syne', sans-serif" }}>
          {images.length}
        </p>
      </div>
    </Card>
  );
}

// ─── Empty State ──────────────────────────────────────────
function EmptyState() {
  return (
    <div className="text-center py-16 px-4 animate-fade-up">
      <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-primary/10 flex items-center justify-center animate-float">
        <ImageIcon className="w-10 h-10 text-primary/70" />
      </div>
      <h3 className="text-xl font-bold text-foreground mb-2" style={{ fontFamily: "'Syne', sans-serif" }}>
        No images yet
      </h3>
      <p className="text-muted-foreground text-sm max-w-xs mx-auto">
        Upload or capture images above to get started.
      </p>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────
let nextId = 1;

export default function App() {
  const [dark, setDark] = useState(false);
  const [images, setImages] = useState([]);
  const [cameraOpen, setCameraOpen] = useState(false);

  const toggleDark = () => {
    setDark(d => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };

  const addFiles = (files) => {
    const newImgs = files.map(file => ({
      id: nextId++,
      file,
      name: file.name,
      size: file.size,
      preview: URL.createObjectURL(file),
    }));
    setImages(prev => [...prev, ...newImgs]);
  };

  const removeImage = (id) => {
    setImages(prev => {
      const img = prev.find(i => i.id === id);
      if (img) URL.revokeObjectURL(img.preview);
      return prev.filter(i => i.id !== id);
    });
  };

  const clearAll = () => {
    images.forEach(i => URL.revokeObjectURL(i.preview));
    setImages([]);
  };

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      {/* Decorative gradient blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-pink-400/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-cyan-400/5 blur-3xl" />
      </div>

      {cameraOpen && (
        <CameraModal onCapture={addFiles} onClose={() => setCameraOpen(false)} />
      )}

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold leading-none text-foreground truncate" style={{ fontFamily: "'Syne', sans-serif" }}>
                PixelReact
              </h1>
              <p className="text-xs text-muted-foreground hidden sm:block">Upload & Capture Images</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCameraOpen(true)}
              className="rounded-xl sm:hidden"
              title="Take Photo"
            >
              <Camera className="w-5 h-5" />
            </Button>
            {images.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearAll} className="text-destructive hover:text-destructive hover:bg-destructive/10">
                <Trash2 className="w-4 h-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Clear All</span>
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={toggleDark} className="rounded-xl">
              {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <section>
          <UploadZone onFiles={addFiles} onCameraOpen={() => setCameraOpen(true)} />
        </section>

        {images.length > 0 && (
          <section className="animate-fade-up">
            <StatsBar images={images} />
          </section>
        )}

        {images.length > 0 && (
          <section>
            <div className="mb-5">
              <h2 className="text-xl font-bold text-foreground" style={{ fontFamily: "'Syne', sans-serif" }}>
                Your Gallery
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {images.length} image{images.length !== 1 ? "s" : ""}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {images.map((img, i) => (
                <ImageCard key={img.id} item={img} index={i} onRemove={removeImage} />
              ))}
            </div>
          </section>
        )}

        {images.length === 0 && <EmptyState />}
      </main>

      <footer className="border-t border-border mt-16 py-6 text-center text-xs text-muted-foreground">
        <p>PixelReact · Upload and capture images</p>
      </footer>
    </div>
  );
}
