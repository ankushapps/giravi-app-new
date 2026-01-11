import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Breadcrumbs as MuiBreadcrumbs, Link, Typography, IconButton } from '@mui/material'
import { Home as HomeIcon, NavigateNext as NavigateNextIcon } from '@mui/icons-material'

interface BreadcrumbItem {
  label: string
  path?: string
  current?: boolean
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
  className?: string
}

/**
 * Breadcrumb component for navigation hierarchy
 */
export default function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
  const navigate = useNavigate()

  const handleClick = (path?: string) => {
    if (path) {
      navigate(path)
    }
  }

  return (
    <MuiBreadcrumbs
      separator={<NavigateNextIcon fontSize="small" />}
      aria-label="breadcrumb"
      className={className}
      sx={{ fontSize: '0.875rem' }}
    >
      <IconButton
        size="small"
        onClick={() => navigate('/dashboard')}
        aria-label="Go to dashboard"
        sx={{ p: 0.5 }}
      >
        <HomeIcon fontSize="small" />
      </IconButton>
      
      {items.map((item, index) => (
        item.current ? (
          <Typography
            key={index}
            color="text.primary"
            fontWeight="medium"
            fontSize="inherit"
          >
            {item.label}
          </Typography>
        ) : (
          <Link
            key={index}
            component="button"
            underline="hover"
            color="text.secondary"
            onClick={() => handleClick(item.path)}
            disabled={!item.path}
            fontSize="inherit"
            sx={{ cursor: item.path ? 'pointer' : 'default' }}
          >
            {item.label}
          </Link>
        )
      ))}
    </MuiBreadcrumbs>
  )
}