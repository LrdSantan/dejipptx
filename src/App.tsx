import { useState, useRef } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pptxgen from 'pptxgenjs';
import { Upload, FileUp, CheckCircle, RefreshCcw } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

export default function App() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === 'application/pdf') {
        setFile(droppedFile);
      } else {
        alert('Please upload a PDF file.');
      }
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'application/pdf') {
        setFile(selectedFile);
      } else {
        alert('Please upload a PDF file.');
      }
    }
  };

  const processPDF = async () => {
    if (!file) return;

    setIsProcessing(true);
    setIsSuccess(false);
    setProgress(0);
    setStatusText('Reading PDF file...');

    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      
      const numPages = pdf.numPages;
      const pres = new pptxgen();
      pres.layout = 'LAYOUT_16x9';

      for (let i = 1; i <= numPages; i++) {
        setStatusText(`Processing page ${i} of ${numPages}`);
        setProgress(Math.round(((i - 1) / numPages) * 100));

        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.2 });
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Could not get canvas context');
        
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        
        await page.render({
          canvasContext: context,
          viewport: viewport
        }).promise;
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
        
        const slide = pres.addSlide();
        slide.addImage({ data: dataUrl, x: 0, y: 0, w: '100%', h: '100%' });
        setProgress(Math.round((i / numPages) * 100));
      }

      setStatusText('Generating PowerPoint file...');
      await pres.writeFile({ fileName: 'dejipptx-output.pptx' });
      
      setIsSuccess(true);
    } catch (error) {
      console.error(error);
      alert('An error occurred during conversion. Please try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
      setStatusText('');
    }
  };

  const resetApp = () => {
    setFile(null);
    setIsSuccess(false);
    setIsProcessing(false);
    setProgress(0);
    setStatusText('');
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-6">
      {/* Header */}
      <header className="flex flex-col items-center mt-12 mb-8">
        <h1 className="font-display text-7xl md:text-9xl tracking-tight leading-none mb-2 relative">
          DEJIPPTX
          <span className="absolute -bottom-2 left-0 w-full h-2 bg-accent"></span>
        </h1>
        <p className="text-accent text-lg md:text-xl font-bold uppercase mt-4 text-center">
          PDF to PowerPoint &middot; Free &middot; No Upload
        </p>
        <p className="mt-6 text-sm text-gray-400">
          Built by <a href="https://x.com/ifwayodeji" target="_blank" rel="noreferrer" className="text-white hover:text-accent underline decoration-accent underline-offset-4 transition-colors">@ifwayodeji</a>
        </p>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center w-full max-w-2xl mx-auto mb-16">
        
        {!file && !isSuccess && (
          <div 
            className={`w-full p-12 border-4 border-dashed transition-all duration-300 flex flex-col items-center justify-center cursor-pointer ${isDragging ? 'border-accent bg-accent/10' : 'border-white/20 hover:border-accent/50'}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={48} className={`mb-6 ${isDragging ? 'text-accent' : 'text-white'}`} />
            <h2 className="text-2xl font-bold mb-2 text-center">Drag & Drop your PDF here</h2>
            <p className="text-gray-400 text-center mb-6">Or click to browse from your device</p>
            <input 
              type="file" 
              accept=".pdf,application/pdf" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />
            <button className="brutalist-border px-6 py-3 brutalist-button bg-black">
              Select PDF
            </button>
          </div>
        )}

        {file && !isProcessing && !isSuccess && (
          <div className="w-full flex flex-col items-center">
            <div className="w-full p-8 border-4 border-white flex flex-col items-center bg-white/5 relative">
              <button 
                onClick={resetApp}
                className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                title="Remove file"
              >
                &times;
              </button>
              <FileUp size={48} className="text-accent mb-4" />
              <h2 className="text-xl font-bold mb-1 text-center break-all">{file.name}</h2>
              <p className="text-gray-400 mb-6">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              
              <div className="w-full border border-[#2a2a2a] bg-[#111] px-4 py-3 mb-8 text-left">
                <p className="text-[#666] text-[11px] tracking-[1.5px] uppercase font-mono mb-1">
                  ⚠ Slides are image-based. Text will not be editable in PowerPoint.
                </p>
                <p className="text-[#444] text-[11px] tracking-[1.5px] uppercase font-mono">
                  For presentations only — not for editing.
                </p>
              </div>

              <button 
                onClick={processPDF}
                className="brutalist-border px-8 py-4 brutalist-button bg-accent text-black w-full text-xl"
              >
                Convert to PPTX
              </button>
            </div>
          </div>
        )}

        {isProcessing && (
          <div className="w-full p-8 border-4 border-white flex flex-col items-center bg-white/5">
            <h2 className="text-2xl font-bold mb-8 animate-pulse text-accent">{statusText || 'Processing...'}</h2>
            
            {/* Progress Bar Container */}
            <div className="w-full h-8 border-2 border-white relative overflow-hidden bg-black mb-4">
              <div 
                className="h-full bg-accent transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <p className="text-xl font-bold">{progress}%</p>
          </div>
        )}

        {isSuccess && (
          <div className="w-full p-8 border-4 border-accent flex flex-col items-center bg-accent/10">
            <CheckCircle size={64} className="text-accent mb-6" />
            <h2 className="text-3xl font-bold mb-2 text-accent text-center">Conversion Complete!</h2>
            <p className="text-white mb-8 text-center">Your PowerPoint presentation has been downloaded.</p>
            
            <button 
              onClick={resetApp}
              className="brutalist-border border-white px-8 py-4 brutalist-button bg-black text-white w-full flex items-center justify-center gap-2"
            >
              <RefreshCcw size={20} /> Convert Another File
            </button>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="w-full border-t-2 border-white/20 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-gray-500">
        <p className="font-display tracking-widest text-lg text-white">DEJIPPTX</p>
        <p>All processing happens locally in your browser.</p>
        <a href="https://x.com/ifwayodeji" target="_blank" rel="noreferrer" className="hover:text-accent transition-colors">
          @ifwayodeji
        </a>
      </footer>
    </div>
  );
}
