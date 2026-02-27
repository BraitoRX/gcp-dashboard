# Feature Research

**Domain:** GCP Compute Engine Dashboard  
**Researched:** 2026-02-27  
**Confidence:** HIGH (Based on official GCP documentation and API references)

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **VM Instance List** | Core visibility into what VMs exist | Low | Basic API: `instances.list`, `instances.aggregatedList`. Shows name, zone, status, machine type |
| **Instance Status Display** | Must know if VM is RUNNING, STOPPED, TERMINATED | Low | `status` field in Instance resource. Real-time via API |
| **Start/Stop Operations** | Basic lifecycle management | Low | `instances.start`, `instances.stop` endpoints. Async operations requiring polling |
| **Machine Type Info** | Users need to know CPU/memory specs | Low | Available in instance response: `machineType` (e.g., e2-medium) |
| **Zone/Region Display** | GCP is zonal - location critical | Low | `zone` field in Instance resource |
| **Creation Timestamp** | Know when VM was created | Low | `creationTimestamp` field |
| **Auto-refresh** | Data gets stale quickly | Medium | Requires polling strategy. GCP Monitoring API for metrics, Compute API for state |
| **Error States** | VMs can fail - users need to know | Low | `status` = PROVISIONING, STAGING, RUNNING, STOPPING, SUSPENDING, SUSPENDED, REPAIRING, TERMINATED |
| **External IP Display** | Essential for SSH access | Low | `networkInterfaces[].accessConfigs[].natIP` |
| **Disk Info** | Boot disk and attached disks | Medium | `disks[]` array with disk size, type, mode |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Live Metrics (CPU/Memory/Network)** | See actual performance, not just state | High | Requires Cloud Monitoring API integration. Metrics: `compute.googleapis.com/instance/cpu/utilization`, `compute.googleapis.com/instance/memory/utilization`. Must use `projects.timeSeries.list` |
| **Sparkline Charts** | Visual trend of recent performance | Medium | Requires metric history. Need to fetch time series data with alignment/windowing |
| **One-Click SSH** | Browser-based terminal access | Medium | Requires IAP tunnel or proxy. GCP console uses in-browser SSH. Alternative: open gcloud command |
| **Cost Estimates** | Show approximate running cost | Medium | Complex pricing model. Can estimate from machine type + disk + running hours |
| **Instance Templates** | Quick deploy from templates | Medium | `instanceTemplates.list` + `instances.insert` with template source |
| **Bulk Operations** | Start/stop multiple VMs at once | Medium | Batch API calls or parallel requests. Must handle partial failures |
| **Filters/Search** | Find VMs across projects/zones | Medium | Client-side filtering on aggregated list results |
| **Tags/Labels Management** | Organize VMs visually | Low | `labels` field in Instance. Can update via `instances.setLabels` |
| **Recent Operations Log** | See start/stop history | Medium | `zoneOperations.list`, `globalOperations.list` |
| **Disk Usage Visualization** | Visual disk utilization | Medium | Requires guest agent for accurate data, or estimate from disk size |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **Real-time Console/Serial Output** | "See what's happening on the VM" | Requires persistent connection, high bandwidth, security concerns | Link to Cloud Logging or SSH instead |
| **VM Creation Wizard** | "Make it easy to create VMs" | High complexity - OS images, networks, disks, startup scripts. Easy to misconfigure | Redirect to GCP Console for complex creation |
| **Multi-Project Management** | "I have many projects" | OAuth scope explosion, token complexity, UI clutter | Single project focus with project selector |
| **Custom Metric Dashboards** | "I want to see my app metrics" | Out of scope - this is Cloud Monitoring territory | Link to Cloud Monitoring |
| **Snapshot Management** | "I want to manage backups" | Complex dependency chain (disks → snapshots → schedules). Risk of data loss if done wrong | Document gcloud commands |
| **Firewall Rule Editing** | "Let me open ports" | Security risk in a personal tool. Easy to accidentally expose VMs | Use VPC firewall rules in console |
| **Instance Group Management** | "I use MIGs" | Adds complexity for autoscaling, health checks, templates. Different mental model | Out of scope - focus on individual VMs |

## Feature Dependencies

```
[OAuth Authentication]
    └──requires──> [Token Management]
        └──requires──> [Session/Storage]

[VM List Display]
    └──requires──> [OAuth + Token]
    └──requires──> [GCP Project Selection]
    └──enhances──> [Auto-refresh]

[Start/Stop Operations]
    └──requires──> [VM List Display]
    └──requires──> [Operation Polling]
    └──enhances──> [Recent Operations Log]

[Live Metrics]
    └──requires──> [VM List Display]
    └──requires──> [Cloud Monitoring API]
    └──enhances──> [Sparkline Charts]

[Create VM]
    └──requires──> [VM List Display]
    └──requires──> [Machine Types API]
    └──requires──> [Images API]
    └──conflicts──> [Anti-feature: Creation Wizard Complexity]

[One-Click SSH]
    └──requires──> [VM in RUNNING state]
    └──requires──> [External IP or IAP]
```

### Dependency Notes

- **[OAuth Authentication] requires backend:** Tokens must never be exposed to frontend
- **[Live Metrics] requires Cloud Monitoring:** Separate API from Compute Engine
- **[Start/Stop] requires async handling:** Operations take 10-60 seconds, need polling
- **[Create VM] is high complexity:** Many required fields (zone, machine type, image, disk size). Easy to create expensive or broken VMs

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to validate the concept.

- [ ] **OAuth Login** — Users must authenticate to see their data
- [ ] **Project Selection** — Pick which GCP project to view
- [ ] **VM List with Status** — See all VMs and their current state (RUNNING/STOPPED)
- [ ] **Basic VM Details** — Name, zone, machine type, creation time, external IP
- [ ] **Start/Stop Buttons** — Basic lifecycle control with loading states
- [ ] **Auto-refresh** — Poll every 30s to keep status current
- [ ] **Error Handling** — Handle API failures gracefully (rate limits, permissions)

### Add After Validation (v1.x)

Features to add once core is working.

- [ ] **Live CPU Metrics** — Basic CPU utilization from Cloud Monitoring
- [ ] **Sparkline Charts** — Visual representation of recent CPU usage
- [ ] **Disk Information** — Boot disk size and type
- [ ] **Labels Display** — Show VM labels/tags
- [ ] **Filters** — Filter VMs by status, zone, or name
- [ ] **Recent Operations** — Show last 10 start/stop operations with timestamps

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] **Create VM from Template** — Simplified creation flow using existing templates
- [ ] **Bulk Operations** — Multi-select start/stop
- [ ] **Memory Metrics** — Requires guest agent on VMs
- [ ] **Network Metrics** — Ingress/ egress bytes
- [ ] **Cost Estimates** — Rough running cost calculator
- [ ] **Browser SSH** — In-browser terminal (high complexity)

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| OAuth Login | HIGH | MEDIUM | P1 |
| VM List | HIGH | LOW | P1 |
| Start/Stop | HIGH | LOW | P1 |
| Basic VM Details | HIGH | LOW | P1 |
| Auto-refresh | MEDIUM | LOW | P1 |
| Error Handling | HIGH | LOW | P1 |
| Live CPU Metrics | MEDIUM | HIGH | P2 |
| Sparklines | MEDIUM | MEDIUM | P2 |
| Filters/Search | MEDIUM | LOW | P2 |
| Disk Info | MEDIUM | LOW | P2 |
| Create VM | LOW | HIGH | P3 |
| Bulk Operations | LOW | MEDIUM | P3 |
| Cost Estimates | LOW | HIGH | P3 |
| Browser SSH | LOW | HIGH | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

## Competitor Feature Analysis

| Feature | GCP Console | AWS Console | Azure Portal | Our Approach |
|---------|-------------|-------------|--------------|--------------|
| VM List | Full-featured, dense | Full-featured | Full-featured | Simplified, card-based |
| Start/Stop | Yes + schedule | Yes + schedule | Yes | Yes (manual only) |
| Live Metrics | Yes (detailed) | Yes (CloudWatch) | Yes (Metrics) | Simplified (CPU only) |
| Create VM | Complex wizard | Complex wizard | Complex wizard | Template-based only |
| SSH | In-browser + gcloud | Session Manager | Serial console | gcloud link only |
| Cost Info | Detailed billing | Detailed billing | Detailed billing | Estimates only |
| Multi-project | Yes | Yes (cross-account) | Yes (subscriptions) | Single project |

**Our Differentiation:**
- **Personal tool vs enterprise console** — Focus on simplicity, not comprehensive control
- **Dark theme** — Aesthetic preference for developer tools
- **Card-based layout** — Visual, not table-based like official consoles
- **No overwhelming options** — Hide advanced features (networking, IAM, etc.)

## Sources

- [GCP Compute Engine Instances API](https://cloud.google.com/compute/docs/reference/rest/v1/instances) - HIGH confidence
- [GCP Cloud Monitoring Documentation](https://cloud.google.com/monitoring/docs) - HIGH confidence
- [GCP Compute Engine VM Instance Lifecycle](https://cloud.google.com/compute/docs/instances/instance-lifecycle) - HIGH confidence
- [GCP Compute Engine API Best Practices](https://cloud.google.com/compute/docs/api/best-practices) - HIGH confidence

---
*Feature research for: GCP Compute Engine Dashboard*  
*Researched: 2026-02-27*
