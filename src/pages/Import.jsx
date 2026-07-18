import db from '@/api/base44Client';
import React, { useState, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Upload, FileText, Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { useQueryClient } from '@tanstack/react-query';

export default function Import() {
  const [importedText, setImportedText] = useState('');
  const [fileName, setFileName] = useState('');
  const fileRef = useRef(null);
  const queryClient = useQueryClient();

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.txt')) {
      toast.error('Only .txt files are supported');
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImportedText(ev.target.result);
      toast.success('File imported successfully');
    };
    reader.readAsText(file);
  };

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSaveAsDraft = async () => {
    if (!importedText || saving) return;
    setSaving(true);
    setSaved(false);
    const wordCount = importedText.trim().split(/\s+/).length;
    await db.entities.Draft.create({
      title: fileName || `Import - ${new Date().toLocaleString()}`,
      content: importedText,
      word_count: wordCount,
    });
    queryClient.invalidateQueries({ queryKey: ['drafts'] });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-6 lg:p-10 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Import</h1>
        <p className="text-sm text-muted-foreground mt-1">Upload .txt files to load into the editor</p>
      </div>

      <Card
        className="bg-card border-border border-dashed p-10 text-center cursor-pointer hover:border-sanctum-green/40 transition-colors"
        onClick={() => fileRef.current?.click()}
      >
        <Upload className="w-10 h-10 mx-auto mb-4 text-muted-foreground" />
        <p className="text-foreground font-medium">Click to upload a .txt file</p>
        <p className="text-sm text-muted-foreground mt-1">Or drag and drop</p>
        <input ref={fileRef} type="file" accept=".txt" className="hidden" onChange={handleFileUpload} />
      </Card>

      {importedText && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sanctum-green">
              <Check className="w-4 h-4" />
              <span className="text-sm font-medium">{fileName}</span>
              <span className="text-xs text-muted-foreground">({importedText.trim().split(/\s+/).length} words)</span>
            </div>
            <div className="flex items-center gap-2">
              {saved && (
                <span className="flex items-center gap-1.5 text-sm text-sanctum-green font-medium">
                  <Check className="w-4 h-4" /> Draft saved!
                </span>
              )}
              <Button onClick={handleSaveAsDraft} disabled={saving || saved} className="bg-sanctum-green hover:bg-sanctum-green/90 text-white disabled:opacity-70">
                {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <><FileText className="w-4 h-4 mr-2" /> Save as Draft</>}
              </Button>
            </div>
          </div>
          <Card className="bg-muted border-border p-4 max-h-96 overflow-y-auto">
            <pre className="whitespace-pre-wrap text-sm text-foreground font-inter leading-relaxed">
              {importedText}
            </pre>
          </Card>
        </div>
      )}
    </div>
  );
}