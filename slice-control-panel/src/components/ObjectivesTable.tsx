"use client"

import { useState, useEffect } from "react"
import { Button } from "./ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog"
import { useToast } from "./ui/use-toast"
import { Plus, Edit, Trash2 } from "lucide-react"
import { CreateObjectiveForm } from "./forms/CreateObjectiveForm"
import { useLanguage } from "@/contexts/LanguageContext"
import { ConfirmDialog } from "./ui/confirm-dialog"

interface SLAObjective {
  id: string
  slaProfileId: string
  metricName: string
  targetValue: number
  unit: string
  measurementInterval: string
  createdAt: string
}

interface ObjectivesTableProps {
  profileId: string
}

export function ObjectivesTable({ profileId }: ObjectivesTableProps) {
  const { t } = useLanguage()
  const [objectives, setObjectives] = useState<SLAObjective[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingObjective, setEditingObjective] = useState<SLAObjective | null>(null)
  const [deleteObjectiveId, setDeleteObjectiveId] = useState<string | null>(null)

  const { toast } = useToast()

  useEffect(() => {
    fetchObjectives()
  }, [profileId])

  const fetchObjectives = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/sla-profiles/${profileId}/objectives`)
      if (!response.ok) throw new Error("Failed to fetch objectives")
      const data = await response.json()
      setObjectives(data)
    } catch (error) {
      toast({
        title: t('toast.error'),
        description: t('errors.loadObjectives'),
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/sla-objectives/${id}`, {
        method: "DELETE",
      })
      if (!response.ok) throw new Error("Failed to delete objective")

      setObjectives(objectives.filter((obj) => obj.id !== id))
      toast({
        title: t('toast.success'),
        description: t('objective.deleted'),
      })
    } catch (error) {
      toast({
        title: t('toast.error'),
        description: t('errors.deleteObjective'),
        variant: "destructive",
      })
    }
    setDeleteObjectiveId(null)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const formatInterval = (interval: string) => {
    if (!interval) return 'N/A'
    
    // Parse ISO 8601 duration string (PT1M, PT5M, PT1H, etc.)
    const match = interval.match(/^PT?(?:(\d+)D)?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)
    if (!match) return interval
    
    const [, days, hours, minutes, seconds] = match
    const parts = []
    
    if (days) parts.push(`${days} days`)
    if (hours) parts.push(`${hours} hours`)
    if (minutes) parts.push(`${minutes} minutes`)
    if (seconds) parts.push(`${seconds} seconds`)
    
    return parts.length > 0 ? parts.join(' ') : '1 minute'
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">{t('slaProfiles.objectives')}</h3>
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Objective
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{t('objectives.create')}</DialogTitle>
            </DialogHeader>
            <CreateObjectiveForm
              profileId={profileId}
              onSuccess={() => {
                setIsCreateModalOpen(false)
                fetchObjectives()
              }}
              onCancel={() => setIsCreateModalOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        </div>
      ) : objectives.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('objective.metric')}</TableHead>
              <TableHead>{t('objectives.table.targetValue')}</TableHead>
              <TableHead>{t('objectives.unit')}</TableHead>
              <TableHead>{t('objectives.measurementInterval')}</TableHead>
              <TableHead>{t('objectives.table.creationDate')}</TableHead>
              <TableHead>{t('objectives.table.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {objectives.map((objective) => (
              <TableRow key={objective.id}>
                <TableCell className="font-medium">{objective.metricName}</TableCell>
                <TableCell>{objective.targetValue}</TableCell>
                <TableCell>{objective.unit}</TableCell>
                <TableCell>{formatInterval(objective.measurementInterval)}</TableCell>
                <TableCell className="text-sm text-gray-500">{formatDate(objective.createdAt)}</TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="sm" onClick={() => setEditingObjective(objective)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Edit SLA Objective</DialogTitle>
                        </DialogHeader>
                        <CreateObjectiveForm
                          profileId={profileId}
                          objective={editingObjective}
                          onSuccess={() => {
                            setEditingObjective(null)
                            fetchObjectives()
                          }}
                          onCancel={() => setEditingObjective(null)}
                        />
                      </DialogContent>
                    </Dialog>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteObjectiveId(objective.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <div className="text-center py-8">
          <h4 className="text-md font-medium text-gray-900 mb-2">{t('objectives.noData')}</h4>
          <p className="text-gray-500 text-sm">{t('slaProfiles.noObjectives')}</p>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteObjectiveId}
        onOpenChange={() => setDeleteObjectiveId(null)}
        title={t('objectives.edit')}
        description={t('errors.deleteObjective')}
        onConfirm={() => deleteObjectiveId && handleDelete(deleteObjectiveId)}
      />
    </div>
  )
}
