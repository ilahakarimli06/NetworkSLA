"use client"

import { useNavigate } from "react-router-dom"
import CreateHybridSliceForm from "../components/forms/CreateHybridSliceForm"

export default function CreateSlicePage() {
  const navigate = useNavigate()

  const handleSuccess = () => {
    navigate("/slices")
  }

  const handleCancel = () => {
    navigate("/slices")
  }

  return (
    <CreateHybridSliceForm onSuccess={handleSuccess} onCancel={handleCancel} />
  )
} 