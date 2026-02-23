"use client"

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import { Alert, AlertDescription } from './ui/alert'
import { useToast } from './ui/use-toast'
import { profileMatchingApi } from '@/api/profileMatching'
import type { 
  ProfileMatchingRequestDto, 
  ProfileMatchingResponseDto, 
  ProfileMatchingResultDto,
  RequiredMetricDto 
} from '@/types/api'
import { 
  CheckCircle, 
  AlertTriangle, 
  Star, 
  Info, 
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react'

interface ProfileMatchingProps {
  requiredMetrics: RequiredMetricDto[]
  sliceType?: string
  applicationType?: string
  onProfileSelect?: (profileId: string) => void
  className?: string
}

export default function ProfileMatching({
  requiredMetrics,
  sliceType,
  applicationType,
  onProfileSelect,
  className = ''
}: ProfileMatchingProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [results, setResults] = useState<ProfileMatchingResponseDto | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    if (requiredMetrics.length > 0) {
      findMatchingProfiles()
    }
  }, [requiredMetrics, sliceType, applicationType])

  const findMatchingProfiles = async () => {
    if (requiredMetrics.length === 0) return

    setIsLoading(true)
    setError(null)

    try {
      const request: ProfileMatchingRequestDto = {
        requiredMetrics,
        sliceType,
        applicationType
      }

      const response = await profileMatchingApi.findBestMatches(request)
      setResults(response)
      
      if (response.hasMatches) {
        toast({
          title: "Profile matches found",
          description: `Found ${response.results.length} matching profiles out of ${response.totalProfilesEvaluated} evaluated.`,
        })
      } else {
        toast({
          title: "No matches found",
          description: "No existing SLA profiles match your requirements. Consider creating a new profile.",
          variant: "destructive"
        })
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to find matching profiles'
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleProfileSelect = (profileId: string) => {
    if (onProfileSelect) {
      onProfileSelect(profileId)
      toast({
        title: "Profile selected",
        description: "SLA profile has been selected for your slice.",
      })
    }
  }

  const getDirectionIcon = (direction: string) => {
    switch (direction.toLowerCase()) {
      case 'minimize':
        return <TrendingDown className="w-4 h-4 text-blue-500" />
      case 'maximize':
        return <TrendingUp className="w-4 h-4 text-green-500" />
      case 'meet':
        return <Minus className="w-4 h-4 text-gray-500" />
      default:
        return <Minus className="w-4 h-4 text-gray-500" />
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'bg-green-100 text-green-800'
    if (score >= 0.6) return 'bg-yellow-100 text-yellow-800'
    if (score >= 0.4) return 'bg-orange-100 text-orange-800'
    return 'bg-red-100 text-red-800'
  }

  if (requiredMetrics.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="w-5 h-5" />
            Profile Matching
          </CardTitle>
          <CardDescription>
            Add required metrics to find matching SLA profiles
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="w-5 h-5" />
          Profile Matching Results
        </CardTitle>
        <CardDescription>
          Comparing your requirements with {results?.totalProfilesEvaluated || 0} existing SLA profiles
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {isLoading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-sm text-gray-600">Finding matching profiles...</p>
          </div>
        )}

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!isLoading && !error && results && (
          <>
            {results.hasMatches ? (
              <div className="space-y-4">
                {results.results.map((result, index) => (
                  <Card key={result.profile.id} className="border-2 hover:border-blue-300 transition-colors">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-lg">{result.profile.name}</h3>
                            {result.isRecommended && (
                              <Badge variant="default" className="bg-green-100 text-green-800">
                                <Star className="w-3 h-3 mr-1" />
                                Recommended
                              </Badge>
                            )}
                          </div>
                          <Badge variant="outline">{result.profile.category}</Badge>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-600">
                            {result.finalScore.toFixed(3)}
                          </div>
                          <div className="text-sm text-gray-500">
                            Score
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>Base: {result.baseScore.toFixed(3)}</span>
                        {result.bonus > 0 && (
                          <span className="text-green-600">Bonus: +{result.bonus.toFixed(3)}</span>
                        )}
                        <span>Category: {result.profile.category}</span>
                        <span>Objectives: {result.profile.objectives.length}</span>
                      </div>
                    </CardHeader>

                    <CardContent>
                      <div className="space-y-4">
                        {/* Metric Scores Table */}
                        <div>
                          <h4 className="font-medium mb-2">Metric Comparison</h4>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Metric</TableHead>
                                <TableHead>Required</TableHead>
                                <TableHead>Profile</TableHead>
                                <TableHead>Direction</TableHead>
                                <TableHead>Score</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {result.metricScores.map((metric, metricIndex) => (
                                <TableRow key={metricIndex}>
                                  <TableCell className="font-medium">{metric.metricName}</TableCell>
                                  <TableCell>{metric.requiredValue} {metric.unit}</TableCell>
                                  <TableCell>{metric.profileValue} {metric.unit}</TableCell>
                                  <TableCell className="flex items-center gap-1">
                                    {getDirectionIcon(metric.direction)}
                                    <span className="text-xs capitalize">{metric.direction}</span>
                                  </TableCell>
                                  <TableCell>
                                    <Badge className={getScoreColor(metric.score)}>
                                      {metric.score.toFixed(3)}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>

                        {/* Mismatch Reasons */}
                        {result.mismatchReasons.length > 0 && (
                          <div>
                            <h4 className="font-medium mb-2 text-orange-700">Mismatch Reasons</h4>
                            <ul className="space-y-1">
                              {result.mismatchReasons.map((reason, reasonIndex) => (
                                <li key={reasonIndex} className="text-sm text-orange-600 flex items-center gap-2">
                                  <AlertTriangle className="w-3 h-3" />
                                  {reason}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex justify-end gap-2 pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(`/sla-profiles/${result.profile.id}`, '_blank')}
                          >
                            View Profile
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleProfileSelect(result.profile.id)}
                            disabled={!onProfileSelect}
                          >
                            Use This Profile
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  No existing SLA profiles match your requirements. Consider creating a new profile with these metrics.
                </AlertDescription>
              </Alert>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
