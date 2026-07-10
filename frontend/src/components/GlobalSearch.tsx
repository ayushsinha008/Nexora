'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, FolderKanban, CheckSquare, FileText, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useDebounce } from '@/hooks/useDebounce';
import api from '@/lib/axios';

interface SearchResults {
  workspaces: any[];
  tasks: any[];
  documents: any[];
  members: any[];
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [results, setResults] = useState<SearchResults>({ workspaces: [], tasks: [], documents: [], members: [] });
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (open && inputRef.current) {
        inputRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    const fetchResults = async () => {
      if (!debouncedQuery.trim()) {
        setResults({ workspaces: [], tasks: [], documents: [], members: [] });
        return;
      }
      setLoading(true);
      try {
        const res = await api.get(`/search?q=${encodeURIComponent(debouncedQuery)}`);
        setResults(res.data);
      } catch (err) {
        console.error('Search failed', err);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [debouncedQuery]);

  const handleSelect = (url: string) => {
    setOpen(false);
    setQuery('');
    router.push(url);
  };

  const totalResults = results.workspaces.length + results.tasks.length + results.documents.length + results.members.length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="lg:hidden p-2 rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
        aria-label="Search"
      >
        <Search className="h-5 w-5" />
      </button>

      <PopoverTrigger
        className="relative w-full max-w-md hidden lg:flex items-center cursor-pointer min-w-[200px] xl:min-w-[280px] border-0 bg-transparent p-0"
        onClick={() => setOpen(true)}
      >
        <Search className="absolute left-2.5 h-4 w-4 text-muted-foreground pointer-events-none z-10" />
        <div className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-[3.25rem] text-sm outline-none flex items-center text-muted-foreground hover:bg-muted transition-colors">
          <span className="truncate">Search projects, tasks, documents...</span>
        </div>
        <kbd className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground pointer-events-none shrink-0">
          ⌘K
        </kbd>
      </PopoverTrigger>

      <PopoverContent className="w-[calc(100vw-2rem)] max-w-[450px] p-0 shadow-xl" align="start">
        <div className="border-b px-3 flex items-center">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input 
            ref={inputRef}
            placeholder="Type to search..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border-0 focus-visible:ring-0 shadow-none rounded-none"
          />
        </div>
        
        <ScrollArea className="max-h-[300px]">
          <div className="p-2">
            {loading ? (
               <div className="p-4 text-sm text-center text-muted-foreground">Searching...</div>
            ) : query.trim() && totalResults === 0 ? (
               <div className="p-4 text-sm text-center text-muted-foreground">No results found.</div>
            ) : !query.trim() ? (
               <div className="p-4 text-sm text-center text-muted-foreground">Start typing to search across your workspaces.</div>
            ) : (
              <>
                {results.workspaces.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-muted-foreground px-2 py-1 mb-1">Projects</h4>
                    {results.workspaces.map(w => (
                      <button 
                        key={w._id} 
                        onClick={() => handleSelect(`/workspace/${w._id}`)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-muted rounded-md text-left transition-colors"
                      >
                        <FolderKanban className="h-4 w-4 text-primary" />
                        {w.name}
                      </button>
                    ))}
                  </div>
                )}
                
                {results.tasks.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-muted-foreground px-2 py-1 mb-1">Tasks</h4>
                    {results.tasks.map(t => (
                      <button 
                        key={t._id} 
                        onClick={() => handleSelect(`/workspace/${t.workspace}/board?task=${t._id}`)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-muted rounded-md text-left transition-colors"
                      >
                        <CheckSquare className="h-4 w-4 text-status-warning" />
                        {t.title}
                      </button>
                    ))}
                  </div>
                )}

                {results.documents.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-muted-foreground px-2 py-1 mb-1">Documents</h4>
                    {results.documents.map(d => (
                      <button 
                        key={d._id} 
                        onClick={() => handleSelect(`/workspace/${d.workspace}/documents/${d._id}`)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-muted rounded-md text-left transition-colors"
                      >
                        <FileText className="h-4 w-4 text-status-info" />
                        {d.title}
                      </button>
                    ))}
                  </div>
                )}

                {results.members.length > 0 && (
                  <div className="mb-1">
                    <h4 className="text-xs font-semibold text-muted-foreground px-2 py-1 mb-1">Members</h4>
                    {results.members.map(m => (
                      <div key={m._id} className="w-full flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-slate-100 rounded-md text-left transition-colors cursor-default">
                        <User className="h-4 w-4 text-muted-foreground" />
                        {m.name} <span className="text-xs text-muted-foreground">({m.email})</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
