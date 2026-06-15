import React, { useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { SkeletonTableRows } from '@/components/ui/LoadingSkeleton'
import EmptyState from '@/components/ui/EmptyState'

interface DataTableProps<T> {
  columns: ColumnDef<T, unknown>[]
  data: T[]
  isLoading?: boolean
  pageSize?: number
}

export default function DataTable<T>({
  columns,
  data,
  isLoading = false,
  pageSize = 20,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([])

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize },
    },
  })

  const { pageIndex, pageSize: currentPageSize } = table.getState().pagination
  const totalRows = data.length
  const pageStart = pageIndex * currentPageSize + 1
  const pageEnd = Math.min((pageIndex + 1) * currentPageSize, totalRows)

  return (
    <div className="flex flex-col">
      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-earth-200">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sortDir = header.column.getIsSorted()

                  return (
                    <th
                      key={header.id}
                      className="table-header-cell select-none"
                      style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={`flex items-center gap-1.5 ${canSort ? 'cursor-pointer' : ''}`}
                          onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {canSort && (
                            <span className="flex-shrink-0 text-gold-300">
                              {sortDir === 'asc' ? (
                                <ChevronUp size={14} />
                              ) : sortDir === 'desc' ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronsUpDown size={14} className="opacity-50" />
                              )}
                            </span>
                          )}
                        </div>
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>

          <tbody className="bg-white divide-y divide-earth-100">
            {isLoading ? (
              <SkeletonTableRows count={pageSize > 10 ? 8 : pageSize} />
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  <EmptyState
                    title="No records found"
                    description="There are no records to display. Try adjusting your filters or check back later."
                  />
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="table-row-hover">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 text-earth-800 whitespace-nowrap">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!isLoading && totalRows > 0 && (
        <div className="flex items-center justify-between mt-4 px-1">
          <p className="text-sm text-earth-500">
            Showing <span className="font-medium text-earth-700">{pageStart}</span>–
            <span className="font-medium text-earth-700">{pageEnd}</span> of{' '}
            <span className="font-medium text-earth-700">{totalRows}</span> records
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-earth-700 bg-white border border-earth-200 rounded-lg hover:bg-earth-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            {/* Page numbers */}
            <div className="flex items-center gap-1">
              {Array.from({ length: table.getPageCount() }, (_, i) => {
                const current = table.getState().pagination.pageIndex
                // Show max 5 pages around current
                if (
                  table.getPageCount() <= 7 ||
                  i === 0 ||
                  i === table.getPageCount() - 1 ||
                  (i >= current - 1 && i <= current + 1)
                ) {
                  return (
                    <button
                      key={i}
                      onClick={() => table.setPageIndex(i)}
                      className={`w-8 h-8 flex items-center justify-center text-sm rounded-lg transition-colors ${
                        i === current
                          ? 'bg-gold-500 text-forest-900 font-semibold'
                          : 'text-earth-600 hover:bg-earth-100'
                      }`}
                    >
                      {i + 1}
                    </button>
                  )
                } else if (i === current - 2 || i === current + 2) {
                  return (
                    <span key={i} className="w-8 text-center text-earth-400 text-sm">
                      …
                    </span>
                  )
                }
                return null
              })}
            </div>

            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-earth-700 bg-white border border-earth-200 rounded-lg hover:bg-earth-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
