import { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Button,
  Divider,
  Alert
} from '@mui/material'
import { Add, Delete, Upload, Close, Scale as ScaleIcon } from '@mui/icons-material'
import { LoanItemInput } from '../../types'
import { LoanValidator } from '../../utils/loanValidation'
import { FileUploadUtils } from '../../utils/fileUpload'
import NumberField from '../ui/NumberField'

interface ItemManagerProps {
  items: LoanItemInput[]
  onItemsChange: (items: LoanItemInput[]) => void
  itemImages: File[]
  onItemImagesChange: (images: File[]) => void
  errors: Record<string, string>
  disabled?: boolean
}

interface ValidationErrors {
  [key: string]: string
}

/**
 * ItemManager component handles dynamic addition and removal of loan items
 * Includes form fields for item details and image upload functionality
 */
export default function ItemManager({
  items,
  onItemsChange,
  itemImages,
  onItemImagesChange,
  errors,
  disabled = false
}: ItemManagerProps) {
  const [localErrors, setLocalErrors] = useState<ValidationErrors>({})
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [uploadingImages, setUploadingImages] = useState<boolean[]>([])
  const [imageErrors, setImageErrors] = useState<string[]>([])

  const validateItemField = (itemIndex: number, fieldName: string, value: any): string => {
    const fieldPath = `items.${itemIndex}.${fieldName}`
    const fullData = { items }
    return LoanValidator.validateFieldSync(fieldPath, value, fullData)
  }

  const handleItemChange = (itemIndex: number, fieldName: string, value: any) => {
    const updatedItems = [...items]
    updatedItems[itemIndex] = {
      ...updatedItems[itemIndex],
      [fieldName]: value
    }

    onItemsChange(updatedItems)

    // Clear error when user starts typing (only if there was an error)
    const fieldKey = `items.${itemIndex}.${fieldName}`
    if (localErrors[fieldKey]) {
      setLocalErrors(prev => ({
        ...prev,
        [fieldKey]: ''
      }))
    }
  }

  const handleItemBlur = (itemIndex: number, fieldName: string, value: any) => {
    // Validate field on blur
    const error = validateItemField(itemIndex, fieldName, value)
    const fieldKey = `items.${itemIndex}.${fieldName}`
    setLocalErrors(prev => ({
      ...prev,
      [fieldKey]: error
    }))

    // Special validation for gross weight when net weight changes
    if (fieldName === 'netWeight') {
      const item = items[itemIndex]
      if (item.grossWeight) {
        const grossWeightError = validateItemField(itemIndex, 'grossWeight', item.grossWeight)
        setLocalErrors(prev => ({
          ...prev,
          [`items.${itemIndex}.grossWeight`]: grossWeightError
        }))
      }
    }

    // Special validation for net weight when gross weight changes
    if (fieldName === 'grossWeight') {
      const item = items[itemIndex]
      if (item.netWeight) {
        const netWeightError = validateItemField(itemIndex, 'netWeight', item.netWeight)
        setLocalErrors(prev => ({
          ...prev,
          [`items.${itemIndex}.netWeight`]: netWeightError
        }))
      }
    }
  }

  const handleAddItem = () => {
    const newItem: LoanItemInput = {
      itemName: '',
      itemType: 'Gold',
      itemWorth: 0, 
      netWeight: 0,
      grossWeight: 0,
      itemImageUrl : ''
    }
    onItemsChange([...items, newItem])
    onItemImagesChange([...itemImages, new File([], '')])
    setImagePreviews([...imagePreviews, ''])
    setUploadingImages([...uploadingImages, false])
    setImageErrors([...imageErrors, ''])
  }

  const handleRemoveItem = (itemIndex: number) => {
    const updatedItems = items.filter((_, index) => index !== itemIndex)
    const updatedImages = itemImages.filter((_, index) => index !== itemIndex)
    const updatedPreviews = imagePreviews.filter((_, index) => index !== itemIndex)
    const updatedUploading = uploadingImages.filter((_, index) => index !== itemIndex)
    const updatedImageErrors = imageErrors.filter((_, index) => index !== itemIndex)

    onItemsChange(updatedItems)
    onItemImagesChange(updatedImages)
    setImagePreviews(updatedPreviews)
    setUploadingImages(updatedUploading)
    setImageErrors(updatedImageErrors)

    // Remove errors for this item
    const updatedErrors = { ...localErrors }
    Object.keys(updatedErrors).forEach(key => {
      if (key.startsWith(`items.${itemIndex}.`)) {
        delete updatedErrors[key]
      }
    })
    setLocalErrors(updatedErrors)
  }

  const handleImageUpload = async (itemIndex: number, file: File) => {
    // Set uploading state
    const updatedUploading = [...uploadingImages]
    updatedUploading[itemIndex] = true
    setUploadingImages(updatedUploading)

    // Clear previous errors
    const updatedImageErrors = [...imageErrors]
    updatedImageErrors[itemIndex] = ''
    setImageErrors(updatedImageErrors)

    try {
      // Process file (validate and compress)
      const result = await FileUploadUtils.processFileForUpload(file, {
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.8,
        maxSizeKB: 500
      })

      // Update images and previews
      const updatedImages = [...itemImages]
      updatedImages[itemIndex] = result.file
      onItemImagesChange(updatedImages)

      const updatedPreviews = [...imagePreviews]
      updatedPreviews[itemIndex] = result.preview
      setImagePreviews(updatedPreviews)

    } catch (error) {
      console.error('Error processing image:', error)
      const updatedImageErrors = [...imageErrors]
      updatedImageErrors[itemIndex] = error instanceof Error ? error.message : 'Failed to process image'
      setImageErrors(updatedImageErrors)
    } finally {
      // Clear uploading state
      const updatedUploading = [...uploadingImages]
      updatedUploading[itemIndex] = false
      setUploadingImages(updatedUploading)
    }
  }

  const handleRemoveImage = (itemIndex: number) => {
    const updatedImages = [...itemImages]
    updatedImages[itemIndex] = new File([], '')
    onItemImagesChange(updatedImages)

    const updatedPreviews = [...imagePreviews]
    updatedPreviews[itemIndex] = ''
    setImagePreviews(updatedPreviews)

    const updatedImageErrors = [...imageErrors]
    updatedImageErrors[itemIndex] = ''
    setImageErrors(updatedImageErrors)
  }

  const getFieldError = (fieldKey: string): string => {
    return errors[fieldKey] || localErrors[fieldKey] || ''
  }

  // Create drag and drop handlers for each item
  const createDragDropHandlers = (itemIndex: number) => {
    return FileUploadUtils.createDragDropHandlers(
      (result) => {
        const updatedImages = [...itemImages]
        updatedImages[itemIndex] = result.file
        onItemImagesChange(updatedImages)

        const updatedPreviews = [...imagePreviews]
        updatedPreviews[itemIndex] = result.preview
        setImagePreviews(updatedPreviews)
      },
      (error) => {
        const updatedImageErrors = [...imageErrors]
        updatedImageErrors[itemIndex] = error
        setImageErrors(updatedImageErrors)
      },
      {
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.8,
        maxSizeKB: 500
      }
    )
  }

  // Add first item if none exist (only on mount)
  useEffect(() => {
    if (items.length === 0) {
      const newItem: LoanItemInput = {
        itemName: '',
        itemType: 'Gold',
        itemWorth: 0,
        netWeight: 0,
        grossWeight: 0,
        itemImageUrl: ''
      }
      onItemsChange([newItem])
      onItemImagesChange([new File([], '')])
      setImagePreviews([''])
      setUploadingImages([false])
      setImageErrors([''])
    }
  }, []) // Empty dependency array means this only runs once on mount

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Items</Typography>
        <Typography variant="body2" color="text.secondary">At least one item is required</Typography>
      </Box>

      {items.map((item, itemIndex) => (
        <Box
          key={itemIndex}
          sx={{
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            p: 3,
            bgcolor: 'grey.50',
            display: 'flex',
            flexDirection: 'column',
            gap: 2
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle1" fontWeight="medium">Item {itemIndex + 1}</Typography>
            {items.length > 1 && (
              <IconButton
                onClick={() => handleRemoveItem(itemIndex)}
                disabled={disabled}
                color="error"
                size="small"
                aria-label={`Remove item ${itemIndex + 1}`}
              >
                <Delete fontSize="small" />
              </IconButton>
            )}
          </Box>

          {/* Item Name */}
          <TextField
            fullWidth
            label="Item Name"
            required
            value={item.itemName || ''}
            onChange={(e) => handleItemChange(itemIndex, 'itemName', e.target.value)}
            onBlur={(e) => handleItemBlur(itemIndex, 'itemName', e.target.value)}
            disabled={disabled}
            error={!!getFieldError(`items.${itemIndex}.itemName`)}
            helperText={getFieldError(`items.${itemIndex}.itemName`)}
            placeholder="Enter item name"
          />

          {/* Item Type and Item Worth */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <FormControl fullWidth required error={!!getFieldError(`items.${itemIndex}.itemType`)}>
              <InputLabel id={`itemType-${itemIndex}-label`}>Item Type</InputLabel>
              <Select
                labelId={`itemType-${itemIndex}-label`}
                id={`itemType-${itemIndex}`}
                value={item.itemType}
                label="Item Type"
                onChange={(e) => handleItemChange(itemIndex, 'itemType', e.target.value)}
                disabled={disabled}
              >
                <MenuItem value="Gold">Gold</MenuItem>
                <MenuItem value="Silver">Silver</MenuItem>
              </Select>
              {getFieldError(`items.${itemIndex}.itemType`) && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
                  {getFieldError(`items.${itemIndex}.itemType`)}
                </Typography>
              )}
            </FormControl>

            <NumberField
              fullWidth
              // type="number"
              label="Item Worth (₹)"
              required
              value={item.itemWorth || ''}
              onChange={(e) => handleItemChange(itemIndex, 'itemWorth', e.target.value)}
              onBlur={(e) => handleItemBlur(itemIndex, 'itemWorth', e.target.value)}
              disabled={disabled}
              error={!!getFieldError(`items.${itemIndex}.itemWorth`)}
              helperText={getFieldError(`items.${itemIndex}.itemWorth`)}
              inputProps={{
                min: 1,
                step: 1,
              }}
              placeholder="Enter item worth"
            />
          </Box>

          {/* Net Weight and Gross Weight */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <NumberField
              fullWidth
              // type="number"
              label="Gross Weight (grams)"
              required
              value={item.grossWeight || ''}
              onChange={(e) => handleItemChange(itemIndex, 'grossWeight', e.target.value)}
              onBlur={(e) => handleItemBlur(itemIndex, 'grossWeight', e.target.value)}
              disabled={disabled}
              error={!!getFieldError(`items.${itemIndex}.grossWeight`)}
              helperText={getFieldError(`items.${itemIndex}.grossWeight`)}
              inputProps={{
                min: 0.1,
                step: 0.1,
              }}
              placeholder="Enter gross weight"
            />

            <NumberField
              fullWidth
              // type="number"
              label="Net Weight (grams)"
              required
              value={item.netWeight || ''}
              onChange={(e) => handleItemChange(itemIndex, 'netWeight', e.target.value)}
              onBlur={(e) => handleItemBlur(itemIndex, 'netWeight', e.target.value)}
              disabled={disabled}
              error={!!getFieldError(`items.${itemIndex}.netWeight`)}
              helperText={getFieldError(`items.${itemIndex}.netWeight`)}
              inputProps={{
                min: 0.1,
                step: 0.1,
              }}
              placeholder="Enter net weight"
            />
          </Box>

          {/* Image Upload */}
          <Box>
            <Typography variant="body2" fontWeight="medium" sx={{ mb: 1 }}>
              Item Image
            </Typography>
            <Box>
              {!imagePreviews[itemIndex] ? (
                <Box
                  component="label"
                  htmlFor={`itemImage-${itemIndex}`}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    height: 128,
                    border: 2,
                    borderStyle: 'dashed',
                    borderColor: disabled || uploadingImages[itemIndex] ? 'grey.300' : 'grey.400',
                    borderRadius: 2,
                    cursor: disabled || uploadingImages[itemIndex] ? 'not-allowed' : 'pointer',
                    bgcolor: disabled || uploadingImages[itemIndex] ? 'grey.100' : 'background.paper',
                    '&:hover': disabled || uploadingImages[itemIndex] ? {} : {
                      borderColor: 'primary.main',
                      bgcolor: 'primary.50',
                    },
                    transition: 'all 0.2s',
                  }}
                  {...(disabled || uploadingImages[itemIndex] ? {} : createDragDropHandlers(itemIndex))}
                >
                  <Box sx={{ textAlign: 'center' }}>
                    {uploadingImages[itemIndex] ? (
                      <>
                        <Box
                          sx={{
                            width: 32,
                            height: 32,
                            border: 2,
                            borderColor: 'primary.main',
                            borderTopColor: 'transparent',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite',
                            mx: 'auto',
                            '@keyframes spin': {
                              '0%': { transform: 'rotate(0deg)' },
                              '100%': { transform: 'rotate(360deg)' },
                            },
                          }}
                        />
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          Processing image...
                        </Typography>
                      </>
                    ) : (
                      <>
                        <Upload sx={{ fontSize: 32, color: 'text.secondary', mx: 'auto' }} />
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          Click to upload or drag & drop
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          PNG, JPG, WebP up to 10MB
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Images will be compressed automatically
                        </Typography>
                      </>
                    )}
                  </Box>
                </Box>
              ) : (
                <Box
                  sx={{
                    position: 'relative',
                    width: '100%',
                    height: 128,
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 2,
                    overflow: 'hidden',
                    boxShadow: 1,
                  }}
                >
                  <Box
                    component="img"
                    src={imagePreviews[itemIndex]}
                    alt={`Preview for ${item.itemName || 'item'}`}
                    sx={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                  <IconButton
                    onClick={() => handleRemoveImage(itemIndex)}
                    disabled={disabled || uploadingImages[itemIndex]}
                    sx={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      bgcolor: 'error.main',
                      color: 'white',
                      '&:hover': {
                        bgcolor: 'error.dark',
                      },
                      '&:disabled': {
                        opacity: 0.5,
                      },
                    }}
                    size="small"
                    aria-label="Remove image"
                  >
                    <Close fontSize="small" />
                  </IconButton>
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 8,
                      left: 8,
                      bgcolor: 'rgba(0, 0, 0, 0.5)',
                      color: 'white',
                      px: 1,
                      py: 0.5,
                      borderRadius: 1,
                    }}
                  >
                    <Typography variant="caption">
                      {itemImages[itemIndex] && FileUploadUtils.formatFileSize(itemImages[itemIndex].size)}
                    </Typography>
                  </Box>
                </Box>
              )}

              <input
                type="file"
                id={`itemImage-${itemIndex}`}
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    handleImageUpload(itemIndex, file)
                  }
                }}
                disabled={disabled || uploadingImages[itemIndex]}
                style={{ display: 'none' }}
              />
            </Box>

            {/* Image Error */}
            {imageErrors[itemIndex] && (
              <Alert severity="error" sx={{ mt: 1 }}>
                {imageErrors[itemIndex]}
              </Alert>
            )}

            {/* Upload Instructions */}
            {!imagePreviews[itemIndex] && !uploadingImages[itemIndex] && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  • Supported formats: JPEG, PNG, WebP
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  • Maximum file size: 5MB
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      ))}

      {/* Add Another Item Button */}
      <Button
        fullWidth
        variant="outlined"
        startIcon={<Add />}
        onClick={handleAddItem}
        disabled={disabled}
        sx={{
          py: 2,
          borderWidth: 2,
          borderStyle: 'dashed',
          '&:hover': {
            borderWidth: 2,
            borderStyle: 'dashed',
          },
        }}
      >
        Add Another Item
      </Button>
    </Box>
  )
}