/**
 * File upload utilities for handling image uploads with compression and validation
 */

export interface FileValidationResult {
  isValid: boolean
  error?: string
}

export interface ImageCompressionOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number
  maxSizeKB?: number
}

export class FileUploadUtils {
  // Supported image types
  static readonly SUPPORTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  
  // Default limits
  static readonly DEFAULT_MAX_SIZE = 10 * 1024 * 1024 // 10MB
  static readonly DEFAULT_COMPRESSED_SIZE = 500 * 1024 // 500KB
  static readonly DEFAULT_MAX_WIDTH = 1920
  static readonly DEFAULT_MAX_HEIGHT = 1080
  static readonly DEFAULT_QUALITY = 0.8

  /**
   * Validate file before upload
   */
  static validateFile(file: File): FileValidationResult {
    if (!file) {
      return { isValid: false, error: 'No file selected' }
    }

    // Check file type
    if (!this.SUPPORTED_TYPES.includes(file.type)) {
      return { 
        isValid: false, 
        error: 'Unsupported file type. Please use JPEG, PNG, or WebP images.' 
      }
    }

    // Check file size
    if (file.size > this.DEFAULT_MAX_SIZE) {
      return { 
        isValid: false, 
        error: `File size too large. Maximum size is ${this.DEFAULT_MAX_SIZE / (1024 * 1024)}MB.` 
      }
    }

    // Check if file is actually an image
    if (!file.type.startsWith('image/')) {
      return { isValid: false, error: 'File must be an image' }
    }

    return { isValid: true }
  }

  /**
   * Create image preview URL
   */
  static createPreviewUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        resolve(e.target?.result as string)
      }
      reader.onerror = () => {
        reject(new Error('Failed to read file'))
      }
      reader.readAsDataURL(file)
    })
  }

  /**
   * Compress image file
   */
  static compressImage(
    file: File, 
    options: ImageCompressionOptions = {}
  ): Promise<File> {
    return new Promise((resolve, reject) => {
      const {
        maxWidth = this.DEFAULT_MAX_WIDTH,
        maxHeight = this.DEFAULT_MAX_HEIGHT,
        quality = this.DEFAULT_QUALITY,
        maxSizeKB = this.DEFAULT_COMPRESSED_SIZE / 1024
      } = options

      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const img = new Image()

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img
        
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width *= ratio
          height *= ratio
        }

        canvas.width = width
        canvas.height = height

        // Draw and compress
        ctx?.drawImage(img, 0, 0, width, height)
        
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress image'))
              return
            }

            // Check if compression was effective
            if (blob.size > maxSizeKB * 1024) {
              // Try with lower quality
              canvas.toBlob(
                (secondBlob) => {
                  if (!secondBlob) {
                    reject(new Error('Failed to compress image'))
                    return
                  }
                  
                  const compressedFile = new File(
                    [secondBlob], 
                    file.name, 
                    { type: file.type }
                  )
                  resolve(compressedFile)
                },
                file.type,
                quality * 0.7 // Lower quality for second attempt
              )
            } else {
              const compressedFile = new File(
                [blob], 
                file.name, 
                { type: file.type }
              )
              resolve(compressedFile)
            }
          },
          file.type,
          quality
        )
      }

      img.onerror = () => {
        reject(new Error('Failed to load image'))
      }

      img.src = URL.createObjectURL(file)
    })
  }

  /**
   * Process file for upload (validate and compress)
   */
  static async processFileForUpload(
    file: File, 
    options: ImageCompressionOptions = {}
  ): Promise<{ file: File; preview: string }> {
    // Validate file
    const validation = this.validateFile(file)
    if (!validation.isValid) {
      throw new Error(validation.error)
    }

    try {
      // Compress image if it's too large
      let processedFile = file
      if (file.size > this.DEFAULT_COMPRESSED_SIZE) {
        processedFile = await this.compressImage(file, options)
      }

      // Create preview
      const preview = await this.createPreviewUrl(processedFile)

      return { file: processedFile, preview }
    } catch (error) {
      throw new Error(`Failed to process image: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Format file size for display
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  /**
   * Get file extension from filename
   */
  static getFileExtension(filename: string): string {
    return filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2)
  }

  /**
   * Generate unique filename
   */
  static generateUniqueFilename(originalName: string): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 15)
    const extension = this.getFileExtension(originalName)
    return `${timestamp}_${random}.${extension}`
  }

  /**
   * Batch process multiple files
   */
  static async processMultipleFiles(
    files: File[], 
    options: ImageCompressionOptions = {}
  ): Promise<Array<{ file: File; preview: string; originalName: string }>> {
    const results = []
    
    for (const file of files) {
      try {
        const processed = await this.processFileForUpload(file, options)
        results.push({
          ...processed,
          originalName: file.name
        })
      } catch (error) {
        console.error(`Failed to process file ${file.name}:`, error)
        throw error
      }
    }
    
    return results
  }

  /**
   * Create file input change handler
   */
  static createFileInputHandler(
    onFileProcessed: (result: { file: File; preview: string }) => void,
    onError: (error: string) => void,
    options: ImageCompressionOptions = {}
  ) {
    return async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return

      try {
        const result = await this.processFileForUpload(file, options)
        onFileProcessed(result)
      } catch (error) {
        onError(error instanceof Error ? error.message : 'Failed to process file')
      }
    }
  }

  /**
   * Create drag and drop handlers
   */
  static createDragDropHandlers(
    onFileProcessed: (result: { file: File; preview: string }) => void,
    onError: (error: string) => void,
    options: ImageCompressionOptions = {}
  ) {
    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }

    const handleDragEnter = (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }

    const handleDragLeave = (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
    }

    const handleDrop = async (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()

      const files = Array.from(e.dataTransfer.files)
      if (files.length === 0) return

      const file = files[0] // Take only the first file
      try {
        const result = await this.processFileForUpload(file, options)
        onFileProcessed(result)
      } catch (error) {
        onError(error instanceof Error ? error.message : 'Failed to process file')
      }
    }

    return {
      onDragOver: handleDragOver,
      onDragEnter: handleDragEnter,
      onDragLeave: handleDragLeave,
      onDrop: handleDrop
    }
  }
}