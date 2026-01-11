import { useState } from 'react'
import { customerService } from '../services/customerService'

interface FileUploadState {
  uploading: boolean
  error: string | null
  uploadedUrl: string | null
}

export const useFileUpload = () => {
  const [state, setState] = useState<FileUploadState>({
    uploading: false,
    error: null,
    uploadedUrl: null
  })

  const uploadFile = async (file: File): Promise<string | null> => {
    setState({ uploading: true, error: null, uploadedUrl: null })

    try {
      const response = await customerService.uploadFile(file)
      
      if (response.success) {
        setState({ 
          uploading: false, 
          error: null, 
          uploadedUrl: response.data.url 
        })
        return response.data.url
      } else {
        setState({ 
          uploading: false, 
          error: 'Upload failed', 
          uploadedUrl: null 
        })
        return null
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed'
      setState({ 
        uploading: false, 
        error: errorMessage, 
        uploadedUrl: null 
      })
      return null
    }
  }

  const reset = () => {
    setState({ uploading: false, error: null, uploadedUrl: null })
  }

  return {
    ...state,
    uploadFile,
    reset
  }
}