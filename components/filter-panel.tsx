'use client'

import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'

export type SortOption = 'recent' | 'views' | 'oldest'

interface FilterPanelProps {
  includeShorts: boolean
  onIncludeShortsChange: (value: boolean) => void
  sortBy: SortOption
  onSortByChange: (value: SortOption) => void
  minViews: number
  onMinViewsChange: (value: number) => void
  exportLimit: number
  onExportLimitChange: (value: number) => void
  totalVideos: number
  filteredCount: number
  selectedCount: number
}

export function FilterPanel({
  includeShorts,
  onIncludeShortsChange,
  sortBy,
  onSortByChange,
  minViews,
  onMinViewsChange,
  exportLimit,
  onExportLimitChange,
  totalVideos,
  filteredCount,
  selectedCount,
}: FilterPanelProps) {
  return (
    <div className="border border-border rounded-lg p-4 space-y-4 bg-muted/30">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-foreground">Filters</h3>
        <div className="flex gap-2 text-xs text-muted-foreground">
          <span>Showing {filteredCount} videos</span>
          {filteredCount !== totalVideos && (
            <span className="text-muted-foreground/70">
              (filtered from {totalVideos} total)
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Include Shorts Toggle */}
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="include-shorts" className="text-sm">
            Include Shorts
          </Label>
          <Switch
            id="include-shorts"
            checked={includeShorts}
            onCheckedChange={onIncludeShortsChange}
          />
        </div>

        {/* Sort By */}
        <div className="flex items-center gap-2">
          <Label htmlFor="sort-by" className="text-sm whitespace-nowrap">
            Sort by
          </Label>
          <Select value={sortBy} onValueChange={(v) => onSortByChange(v as SortOption)}>
            <SelectTrigger id="sort-by" className="h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Most recent</SelectItem>
              <SelectItem value="views">Most viewed</SelectItem>
              <SelectItem value="oldest">Oldest</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Min Views */}
        <div className="flex items-center gap-2">
          <Label htmlFor="min-views" className="text-sm whitespace-nowrap">
            Min views
          </Label>
          <Input
            id="min-views"
            type="number"
            min={0}
            value={minViews || ''}
            onChange={(e) => onMinViewsChange(parseInt(e.target.value) || 0)}
            placeholder="0"
            className="h-8 text-sm w-24"
          />
        </div>

        {/* Export Limit */}
        <div className="flex items-center gap-2">
          <Label htmlFor="export-limit" className="text-sm whitespace-nowrap">
            Export limit
          </Label>
          <Select value={exportLimit.toString()} onValueChange={(v) => onExportLimitChange(parseInt(v))}>
            <SelectTrigger id="export-limit" className="h-8 text-sm w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="30">30</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="75">75</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Selection status */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <span className="text-sm text-muted-foreground">
          {selectedCount} selected
        </span>
        {selectedCount > exportLimit && (
          <span className="text-xs text-amber-600">
            Only first {exportLimit} will be exported
          </span>
        )}
      </div>
    </div>
  )
}
