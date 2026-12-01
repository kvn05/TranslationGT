export async function extractTextFromUploadedFile(file: File): Promise<string> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.txt')) {
    const raw = await file.text();
    return raw.replace(/\r\n/g, '\n').trim();
  }

  if (lowerName.endsWith('.docx')) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/parse-docx', {
      method: 'POST',
      body: formData,
    });

    const data = (await response.json()) as { text?: string; error?: string };
    if (!response.ok) {
      throw new Error(data.error || 'Failed to parse .docx file.');
    }
    return (data.text ?? '').trim();
  }

  throw new Error('Unsupported file format. Please upload a .txt or .docx file.');
}
