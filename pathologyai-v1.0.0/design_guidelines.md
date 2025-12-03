# Digital Pathology Platform - Design Guidelines

## Design Approach

**System-Based Approach**: Medical diagnostic interface following healthcare design principles with DICOM viewer influences. Prioritizing clarity, precision, and professional medical-grade aesthetics over visual flair. Design optimized for extended use by pathologists requiring high concentration and accuracy.

## Core Design Principles

1. **Clinical Precision**: Every element serves diagnostic purpose
2. **Information Hierarchy**: Critical diagnostic data always prioritized
3. **Professional Restraint**: Minimal decoration, maximum function
4. **Consistency**: Predictable patterns across all workflows

## Typography System

**Primary Font**: Inter (via Google Fonts) - Clinical clarity and excellent screen readability
**Monospace Font**: JetBrains Mono - For technical data, measurements, coordinates

**Hierarchy**:
- Main headings: text-2xl to text-3xl, font-semibold
- Section headers: text-lg to text-xl, font-medium
- Body text: text-sm to text-base, font-normal
- Technical data: text-xs to text-sm, font-mono
- Labels: text-xs, font-medium, uppercase tracking-wide

## Layout System

**Spacing Primitives**: Tailwind units of 2, 4, 6, 8, 12, 16 for consistent medical-grade precision
- Component padding: p-4, p-6
- Section spacing: space-y-6, space-y-8
- Card gaps: gap-4, gap-6
- Margins: m-4, m-6, m-8

**Grid Structure**:
- Main workspace: Full viewport height with fixed header/sidebar
- Sidebar: Fixed 280px (w-70) navigation panel
- Content area: Fluid with max-w-7xl containers for forms/lists
- Image viewer: Unrestricted full-screen capability

## Application Layout Architecture

### Primary Navigation (Left Sidebar)
Fixed sidebar (280px) with:
- Logo/branding at top (h-16)
- Main navigation menu with icons
- User profile section at bottom
- Collapsible capability for maximum screen space

### Top Header Bar
Height: h-16, contains:
- Breadcrumb navigation
- Case/slide identification
- Quick actions (upload, export, settings)
- User avatar and notifications

### Workspace Layouts

**Dashboard View**:
- Grid layout: grid-cols-1 md:grid-cols-2 xl:grid-cols-3
- Stat cards with key metrics (recent cases, pending analyses)
- Recent slides list with thumbnails
- Quick access buttons

**Image Viewer (Core Interface)**:
- Full-screen viewer with minimal chrome
- Floating control panels (semi-transparent backgrounds with backdrop-blur)
- Left panel: Thumbnail navigator, slide metadata
- Right panel: AI analysis results, annotations
- Bottom toolbar: Zoom controls, measurement tools, brightness/contrast
- All panels collapsible for maximum viewing area

**Analysis Page**:
- Split layout: 60/40 image-to-results ratio
- Image section with zoom/pan controls
- Results panel with tabs: AI Analysis, VQA, OCR, Annotations
- Sticky header with slide information

**Upload Interface**:
- Drag-and-drop zone (min-h-96)
- Clear upload status indicators
- Metadata input forms
- Batch upload progress tracking

## Component Library

### Cards
- Medical data cards: rounded-lg, border, p-6
- Slide preview cards: rounded-lg with hover elevation
- Analysis result cards: border-l-4 accent strip, p-4

### Image Viewer Controls
- Floating toolbar: backdrop-blur-lg, rounded-full, px-4, py-2
- Icon buttons: Square (w-10 h-10), rounded-md
- Slider controls: Full-width with precise value display

### Forms
- Input fields: h-10, rounded-md, border, px-3
- Labels: text-sm, font-medium, mb-2
- Field groups: space-y-4
- Medical data inputs with unit indicators

### Tables (Case Lists)
- Striped rows for readability
- Fixed header on scroll
- Row height: h-12
- Cell padding: px-4, py-3
- Sortable columns with icons

### Chat Interface (AI Consultation)
- Fixed bottom panel (h-96) or floating modal
- Message bubbles: User (right-aligned), AI (left-aligned)
- Image attachments displayed inline
- Typing indicators and streaming responses
- Input field with attachment button and send icon

### Buttons
Primary actions: px-6, py-2.5, rounded-md, font-medium
Secondary actions: px-4, py-2, rounded-md
Icon buttons: p-2, rounded-md
Danger actions: Distinct treatment for critical operations

### Modal Dialogs
- Overlay with backdrop-blur
- Modal sizes: sm (max-w-md), md (max-w-lg), lg (max-w-2xl), xl (max-w-4xl)
- Header: p-6, border-b
- Content: p-6
- Footer: p-6, border-t with action buttons

### Loading States
- Skeleton loaders for image thumbnails (aspect-video, rounded-md)
- Spinner for AI processing
- Progress bars for uploads (h-2, rounded-full)

## Image Viewer Specifications

**Zoom Controls**: 
- Zoom range: 25% to 400%
- Preset buttons: Fit, 100%, 200%
- Smooth scroll zoom enabled

**Measurement Tools**:
- Ruler overlay with micrometer scale
- ROI selection (rectangle, circle, freehand)
- Cell counting markers

**Annotation System**:
- Drawing tools overlay
- Color-coded markers for different cell types
- Annotation labels with measurements

## AI Analysis Display

**Results Panel**:
- Tabbed interface: Overview, Detailed Analysis, History
- Confidence scores with visual indicators (progress bars)
- Cell classification results in table format
- Diagnostic suggestions with supporting evidence
- Reference images for comparison

**VQA Interface**:
- Question input field with suggestions
- Streaming answer display
- Image region highlighting based on question context
- Follow-up question prompts

## Accessibility Features

- High contrast mode toggle
- Keyboard navigation for all viewer controls
- Screen reader labels for all interactive elements
- Focus indicators (ring-2, ring-offset-2)
- ARIA labels for medical terminology

## Responsive Behavior

**Desktop (Primary Target)**: 
- Full multi-panel layout
- Sidebar always visible
- Maximum functionality exposed

**Tablet**: 
- Collapsible sidebar
- Stacked panels in analysis view
- Touch-optimized controls (minimum 44px touch targets)

**Mobile**: 
- Single column layout
- Full-screen viewer mode
- Bottom sheet for controls
- Simplified navigation

## Images

**No hero image** - This is a professional medical tool, not a marketing site. Focus on functional interface immediately.

**Image Usage**:
- Slide thumbnails throughout (aspect-video or aspect-square)
- Example pathology images in empty states
- Icon illustrations for upload states
- Cell type reference images in AI analysis panel

## Performance Considerations

- Lazy load slide thumbnails
- Progressive image loading for high-res WSI
- Virtualized lists for large case databases
- Optimized viewer rendering for smooth pan/zoom

## Special Medical Interface Elements

- Slide metadata display: Magnification, stain type, capture date
- Measurement calibration indicator
- Image quality metrics display
- Diagnostic confidence visualization
- Multi-slide comparison view (side-by-side layout)