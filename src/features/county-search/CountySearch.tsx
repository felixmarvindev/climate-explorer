import { memo, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useDashboard } from '@/context/DashboardContext';
import { kenyaCounties } from '@/data/kenya-counties-data';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const normalize = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]/g, '');

const CountySearch = memo(() => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { setSelectedCounty, setMapViewport } = useDashboard();

  const filtered = useMemo(() => {
    if (!query.trim()) return kenyaCounties;
    const q = normalize(query);
    return kenyaCounties.filter((c) =>
      normalize(c.name).includes(q)
    );
  }, [query]);

  const handleSelect = (county: (typeof kenyaCounties)[0]) => {
    setSelectedCounty(county);
    const [lng, lat] = county.center;
    setMapViewport({ lng, lat, zoom: 9 });
    setOpen(false);
    setQuery('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            'h-9 w-[200px] justify-start gap-2 text-muted-foreground font-normal',
            query && 'text-foreground'
          )}
          aria-label="Search and jump to county"
        >
          <Search className="h-4 w-4 shrink-0 opacity-60" />
          <span className="truncate">
            {query ? `Search: ${query}` : 'Search county…'}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Type county name…"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>No county found.</CommandEmpty>
            <CommandGroup heading="Counties">
              {filtered.slice(0, 12).map((county) => (
                <CommandItem
                  key={county.id}
                  value={county.id}
                  onSelect={() => handleSelect(county)}
                  className="cursor-pointer"
                >
                  {county.name}
                </CommandItem>
              ))}
              {filtered.length > 12 && (
                <div className="px-2 py-1.5 text-xs text-muted-foreground">
                  +{filtered.length - 12} more — narrow your search
                </div>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
});

CountySearch.displayName = 'CountySearch';
export default CountySearch;
