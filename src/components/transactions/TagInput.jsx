import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { X, Tag } from 'lucide-react';

export default function TagInput({ tags = [], onChange }) {
  const [input, setInput] = useState('');

  const addTag = (raw) => {
    const tag = raw.trim().replace(/^#*/, '#').replace(/\s+/g, '');
    if (tag.length > 1 && !tags.includes(tag)) {
      onChange([...tags, tag]);
    }
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === ',') {
      e.preventDefault();
      if (input.trim()) addTag(input);
    } else if (e.key === 'Backspace' && !input && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  const removeTag = (tag) => onChange(tags.filter(t => t !== tag));

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 flex-wrap min-h-[40px] px-3 py-2 rounded-md border border-border bg-secondary focus-within:ring-1 focus-within:ring-ring">
        <Tag className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
        {tags.map(tag => (
          <Badge key={tag} variant="secondary" className="text-xs gap-1 bg-primary/10 text-primary border-primary/20 pl-2 pr-1">
            {tag}
            <button type="button" onClick={() => removeTag(tag)} className="hover:text-destructive transition-colors">
              <X className="w-3 h-3" />
            </button>
          </Badge>
        ))}
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => { if (input.trim()) addTag(input); }}
          placeholder={tags.length === 0 ? "#ViagemBahia, #Casamento..." : ''}
          className="flex-1 min-w-[120px] bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      <p className="text-xs text-muted-foreground">Pressione Enter ou espaço para adicionar</p>
    </div>
  );
}