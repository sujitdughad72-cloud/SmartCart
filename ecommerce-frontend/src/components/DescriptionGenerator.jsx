import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { generateProductDescription } from '../services/descriptionService';
import { errorMessage } from '../utils/format';

export default function DescriptionGenerator({ name, category, onGenerated }) {
  const toast = useToast();
  const [generating, setGenerating] = useState(false);
  const disabled = !name.trim() || !category.trim() || generating;

  const generate = async () => {
    setGenerating(true);
    try {
      const description = await generateProductDescription(name.trim(), category.trim());
      onGenerated(description);
    } catch (error) {
      toast.error(errorMessage(
        error,
        error instanceof Error ? error.message : 'Could not generate a product description.',
      ));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <button
      type="button"
      className="btn btn-secondary ai-generate-button"
      onClick={generate}
      disabled={disabled}
    >
      {generating
        ? <><Loader2 size={16} className="spin" /> Generating…</>
        : <><Sparkles size={16} className="ai-generate-sparkle" /> Generate with AI</>}
    </button>
  );
}
