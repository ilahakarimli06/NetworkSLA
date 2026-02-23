# Profile Matching System for Network Slices

> **Kısa Özet (TR)**: Bu modül, oluşturulan dilim (slice) gereksinimlerini mevcut SLA profilleriyle otomatik olarak eşleştirip, en uygun profili önermeyi sağlar. Böylece her yeni dilim için sıfırdan profil oluşturmadan, mevcut profilleri yeniden kullanabilirsiniz.

> **Short Summary (EN)**: This module automatically compares generated network slice requirements with existing SLA profiles and recommends the best matching profile, enabling maximum reuse of existing profiles.

---

## 1. High-Level Overview

- **Goal**: Reuse existing SLA profiles whenever possible instead of always creating new ones.
- **Input**: Slice requirements (metrics + slice type + application type).
- **Output**: Ranked list of SLA profiles with:
  - Matching scores (base, bonus, final)
  - Per-metric scores and mismatch reasons
  - A single **recommended** profile (best match)

The matching logic is fully additive and does **not** introduce breaking changes to existing systems.

---

## 2. Matching Algorithm

### 2.1. Score Formulas

Base and final scores are computed as:

```text
Base Score = Sum of all metric scores / Number of required metrics
Final Score = Base Score + Bonus Points
```

### 2.2. Metric Scoring

For each required metric, a distance is calculated based on direction and value:

- **Minimize** (e.g., latency):  
  \( \text{distance} = \max(0,\ \text{profileValue} - \text{requiredValue}) \)
- **Maximize** (e.g., reliability):  
  \( \text{distance} = \max(0,\ \text{requiredValue} - \text{profileValue}) \)
- **Meet** (e.g., bandwidth):  
  \( \text{distance} = |\text{profileValue} - \text{requiredValue}| \)

**Metric Score**:

```text
Metric Score = 1 / (1 + distance)
```

### 2.3. Bonus Points

Name-based bonuses help distinguish semantically relevant profiles:

- **Slice Type Match**: `+0.1` if profile name contains slice type (`eMBB`, `URLLC`, `mMTC`).
- **Application Type Match**: `+0.1` if profile name contains the application type.

Profiles are sorted by **Final Score**; the highest scoring profile is flagged as **Recommended**.

---

## 3. Backend Implementation

> The backend implementation is additive and plugs into the existing API without changing current behavior.

### 3.1. New DTOs

- `ProfileMatchingRequestDto.cs`  
  Request model containing slice requirements.
- `RequiredMetricDto.cs`  
  Represents a single required metric.
- `ProfileMatchingResultDto.cs`  
  Result for one profile evaluation.
- `ProfileMatchingResponseDto.cs`  
  Full response including all evaluated profiles and best match.

### 3.2. Service Layer

- `IProfileMatchingService.cs` — Service interface.
- `ProfileMatchingService.cs` — Algorithm implementation and orchestration.

The service is registered in `Program.cs`:

```csharp
builder.Services.AddScoped<IProfileMatchingService, ProfileMatchingService>();
```

### 3.3. Controller & Endpoints

- `ProfileMatchingController.cs` — Exposes the profile matching API.

#### POST `/api/ProfileMatching/find-best-matches`

**Purpose**: Evaluate all active SLA profiles for a given slice requirement and return ranked results.

**Request Body Example**:

```json
{
  "requiredMetrics": [
    {
      "name": "latency_requirement_ms",
      "requiredValue": 10,
      "direction": "minimize",
      "unit": "ms"
    },
    {
      "name": "reliability",
      "requiredValue": 99.9,
      "direction": "maximize",
      "unit": "%"
    }
  ],
  "sliceType": "eMBB",
  "applicationType": "videoStreaming"
}
```

**Response Shape**:

```json
{
  "results": [
    {
      "profile": { /* SLA Profile DTO */ },
      "baseScore": 0.85,
      "bonus": 0.2,
      "finalScore": 1.05,
      "metricScores": [ /* Per-metric scores */ ],
      "mismatchReasons": [ /* Reasons for metric mismatches */ ],
      "isRecommended": true
    }
  ],
  "bestMatch": { /* Best matching profile */ },
  "hasMatches": true,
  "totalProfilesEvaluated": 15
}
```

#### POST `/api/ProfileMatching/{profileId}/evaluate`

**Purpose**: Evaluate a **single** SLA profile against given slice requirements.

---

## 4. Frontend Integration

The frontend exposes a reusable component and utility helpers to consume the backend API.

### 4.1. New/Updated Files

1. **Types**  
   - Extended in `src/types/api.ts` to cover profile matching payloads.
2. **API Client**  
   - `src/api/profileMatching.ts` — Functions to call the backend endpoints.
3. **UI Component**  
   - `src/components/ProfileMatching.tsx` — Main profile matching UI.
4. **Utilities**  
   - `src/lib/profileMatchingUtils.ts` — Helper functions for building and validating requests.
5. **Demo Page**  
   - `src/pages/ProfileMatchingDemoPage.tsx` — End-to-end demo page.

### 4.2. Basic Usage Example

```tsx
import ProfileMatching from '@/components/ProfileMatching'

function MyComponent() {
  const requiredMetrics = [
    {
      name: 'latency_requirement_ms',
      requiredValue: 10,
      direction: 'minimize',
      unit: 'ms'
    }
  ]

  const handleProfileSelect = (profileId: string) => {
    console.log('Selected profile:', profileId)
    // Use the selected profile for your slice
  }

  return (
    <ProfileMatching
      requiredMetrics={requiredMetrics}
      sliceType="eMBB"
      applicationType="videoStreaming"
      onProfileSelect={handleProfileSelect}
    />
  )
}
```

---

## 5. Utility Functions

The `profileMatchingUtils.ts` library includes:

- `convertSliceToProfileMatchingRequest()`  
  Converts a slice object into a `ProfileMatchingRequestDto`-compatible structure.
- `getSliceTypeFromServiceType()`  
  Maps internal service types to slice type identifiers (e.g. `eMBB`, `URLLC`).
- `validateProfileMatchingRequest()`  
  Validates required fields and metric consistency before sending to backend.
- `createDefaultProfileMatchingRequest()`  
  Generates sample request data for testing and demo purposes.

---

## 6. Integration with Existing Systems

### 6.1. Non-breaking Changes

- The profile matching module **does not change** existing APIs or data models.
- All new behavior is additive and can be enabled/disabled at the API/UI level.

### 6.2. Automatic Profile Reuse

- During slice creation, the system can:
  - Suggest existing SLA profiles that meet or exceed requirements.
  - Highlight mismatches when no profile is a perfect fit.

### 6.3. Improved User Experience

- Users see:
  - Detailed metric-by-metric comparisons.
  - Clear mismatch reasons.
  - A single recommended profile for quick selection.

---

## 7. Testing & Validation

### 7.1. Backend Testing

You can test the algorithm via the API endpoints:

1. Create test SLA profiles with varied objectives.
2. Send matching requests with different metric combinations.
3. Verify:
   - Distance calculations.
   - Metric scores.
   - Final ranking and recommended profile.

### 7.2. Frontend Testing

Use the demo page (e.g. `/profile-matching-demo`) to:

1. Configure different slice requirements.
2. Try different metric directions and values.
3. Inspect matching results and mismatch reasons.
4. Test profile selection and any follow-up flows.

---

## 8. Configuration

### 8.1. Metric Names

Metric names must match between slice requirements and profile objectives. Common examples:

- `latency_requirement_ms` — Latency in milliseconds
- `reliability` — Reliability percentage
- `packet_loss_rate` — Packet loss percentage
- `bandwidth_mhz` — Bandwidth in MHz
- `gbr_kbps` — Guaranteed bit rate in Kbps
- `mbr_kbps` — Maximum bit rate in Kbps
- `user_count` — Number of users

### 8.2. Direction Values

Supported direction values:

- `minimize` — Lower values are better.
- `maximize` — Higher values are better.
- `meet` — Values should be as close as possible.

---

## 9. Performance Considerations

### 9.1. Database Queries

- Only **active** SLA profiles and their objectives are queried.

### 9.2. Algorithmic Complexity

- Complexity is \( O(n \cdot m) \) where:
  - \( n \) = number of profiles.
  - \( m \) = number of required metrics.

### 9.3. Caching (Recommended for Production)

- Cache frequently accessed profiles and/or computed scores where appropriate.

---

## 10. Future Enhancements

Potential next steps:

1. **Machine Learning Integration**  
   Use historical decisions to improve recommendations.
2. **Weighted Metrics**  
   Allow users to assign different weights/importance per metric.
3. **Profile Clustering**  
   Group similar profiles to speed up matching and simplify UX.
4. **Parallel Processing**  
   Evaluate profiles in parallel when the dataset is large.

---

## 11. Troubleshooting

### 11.1. Common Issues

1. **No matches found**  
   - Verify metric names are aligned between requirements and profile objectives.
2. **Unexpectedly low scores**  
   - Confirm metric directions (`minimize`, `maximize`, `meet`) are correct.
3. **Missing bonus points**  
   - Ensure profile names contain the relevant slice type and/or application type strings.

### 11.2. Debug Information

Enable detailed logging to inspect:

- Per-metric distance and score calculations.
- Applied bonus points.
- Final profile evaluation results.

---

## 12. Summary

The Profile Matching System provides an intelligent, non-intrusive way to **reuse existing SLA profiles** while still meeting specific network slice requirements.  
It offers transparent scoring, clear mismatch explanations, and a streamlined UX for selecting the most appropriate profile.

