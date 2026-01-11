import { Box, Stack, Typography, Button, CircularProgress } from '@mui/material'
import DescriptionIcon from '@mui/icons-material/Description'
import UploadIcon from '@mui/icons-material/Upload'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'

interface FileUploadFieldProps {
  label: string
  file: File | null
  uploading: boolean
  onFileChange: (file: File | null) => void
  accept?: string
  icon?: React.ReactNode
}

export default function FileUploadField({
  label,
  file,
  uploading,
  onFileChange,
  accept = 'image/*,.pdf',
  icon = <DescriptionIcon color="action" />
}: FileUploadFieldProps) {
  return (
    <Box>
      <Box
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
          p: 2
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Stack direction="row" spacing={2} alignItems="center">
            {icon}
            <Typography>{label}</Typography>
          </Stack>
          <Button
            component="label"
            variant="text"
            startIcon={uploading ? <CircularProgress size={16} /> : <UploadIcon />}
            disabled={uploading}
          >
            {uploading ? 'Uploading...' : file ? 'Change' : 'Upload'}
            <input
              type="file"
              hidden
              accept={accept}
              disabled={uploading}
              onChange={(e) => onFileChange(e.target.files?.[0] || null)}
            />
          </Button>
        </Stack>
      </Box>
      {file && !uploading && (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
          <CheckCircleIcon color="success" fontSize="small" />
          <Typography variant="body2" color="success.main">
            {file.name}
          </Typography>
        </Stack>
      )}
    </Box>
  )
}
