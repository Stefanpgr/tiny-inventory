import { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { CATEGORIES, type ProductFilters as Filters } from '@/types'
import { Search, X } from 'lucide-react'

interface ProductFiltersProps {
  filters: Filters
  onChange: (filters: Partial<Filters>) => void
}

export function ProductFilters({ filters, onChange }: ProductFiltersProps) {
  const [searchValue, setSearchValue] = useState(filters.search || '')
  const isFirstRender = useRef(true)

  // Debounce search input by 300ms
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const timer = setTimeout(() => {
      onChange({ search: searchValue })
    }, 300)
    return () => clearTimeout(timer)
  }, [searchValue])

  // Keep local state in sync when filters are cleared externally
  useEffect(() => {
    setSearchValue(filters.search || '')
  }, [filters.search])

  const hasActiveFilters =
    filters.category || filters.minPrice || filters.maxPrice || filters.minStock || filters.search

  const clearFilters = () => {
    setSearchValue('')
    onChange({
      category: '',
      minPrice: undefined,
      maxPrice: undefined,
      minStock: undefined,
      search: '',
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Filters</h3>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="h-7 text-xs">
            <X className="mr-1 h-3 w-3" /> Clear filters
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products…"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select
          value={filters.category || ''}
          onChange={(e) => onChange({ category: e.target.value as Filters['category'] })}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </Select>

        <div>
          <Input
            type="number"
            placeholder="Min price"
            min="0"
            step="0.01"
            value={filters.minPrice ?? ''}
            onChange={(e) => onChange({ minPrice: e.target.value ? parseFloat(e.target.value) : undefined })}
          />
        </div>

        <div>
          <Input
            type="number"
            placeholder="Max price"
            min="0"
            step="0.01"
            value={filters.maxPrice ?? ''}
            onChange={(e) => onChange({ maxPrice: e.target.value ? parseFloat(e.target.value) : undefined })}
          />
        </div>

        <div>
          <Input
            type="number"
            placeholder="Min stock"
            min="0"
            step="1"
            value={filters.minStock ?? ''}
            onChange={(e) => onChange({ minStock: e.target.value ? parseInt(e.target.value, 10) : undefined })}
          />
        </div>
      </div>
    </div>
  )
}
