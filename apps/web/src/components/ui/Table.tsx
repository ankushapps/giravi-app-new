import React from 'react'
import {
  Table as MuiTable,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Box,
  Typography
} from '@mui/material'
import {
  KeyboardArrowUp as ArrowUpIcon,
  KeyboardArrowDown as ArrowDownIcon
} from '@mui/icons-material'
import { LoadingSpinner } from './LoadingSpinner'

export interface TableColumn<T> {
  key: keyof T | string
  label: string
  sortable?: boolean
  render?: (value: any, row: T) => React.ReactNode
  className?: string
}

export interface TableProps<T> {
  data: T[]
  columns: TableColumn<T>[]
  loading?: boolean
  emptyMessage?: string
  onRowClick?: (row: T) => void
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  onSort?: (key: string) => void
}

function Table<T extends Record<string, any>>({
  data,
  columns,
  loading = false,
  emptyMessage = 'No data available',
  onRowClick,
  sortBy,
  sortOrder,
  onSort
}: TableProps<T>) {
  const handleSort = (key: string) => {
    if (onSort) {
      onSort(key)
    }
  }

  if (loading) {
    return (
      <Paper sx={{ borderRadius: 2 }}>
        <Box sx={{ p: 4 }}>
          <LoadingSpinner size="md" text="Loading..." />
        </Box>
      </Paper>
    )
  }

  return (
    <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
      <MuiTable>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell
                key={column.key as string}
                onClick={() => column.sortable && handleSort(column.key as string)}
                sx={{
                  cursor: column.sortable ? 'pointer' : 'default',
                  '&:hover': column.sortable ? { bgcolor: 'grey.100' } : {},
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  fontSize: '0.75rem',
                  letterSpacing: '0.05em',
                }}
                className={column.className}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <span>{column.label}</span>
                  {column.sortable && (
                    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                      <ArrowUpIcon
                        sx={{
                          fontSize: 16,
                          color: sortBy === column.key && sortOrder === 'asc' ? 'primary.main' : 'grey.400'
                        }}
                      />
                      <ArrowDownIcon
                        sx={{
                          fontSize: 16,
                          mt: -0.5,
                          color: sortBy === column.key && sortOrder === 'desc' ? 'primary.main' : 'grey.400'
                        }}
                      />
                    </Box>
                  )}
                </Box>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">{emptyMessage}</Typography>
              </TableCell>
            </TableRow>
          ) : (
            data.map((row, index) => (
              <TableRow
                key={index}
                hover
                onClick={() => onRowClick && onRowClick(row)}
                sx={{
                  cursor: onRowClick ? 'pointer' : 'default',
                }}
              >
                {columns.map((column) => {
                  const value = row[column.key as keyof T]
                  return (
                    <TableCell
                      key={column.key as string}
                      className={column.className}
                    >
                      {column.render ? column.render(value, row) : value}
                    </TableCell>
                  )
                })}
              </TableRow>
            ))
          )}
        </TableBody>
      </MuiTable>
    </TableContainer>
  )
}

export { Table }