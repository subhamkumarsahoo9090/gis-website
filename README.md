# Tech Culture Maps

An interactive mapping application built with Next.js 14 for visualizing tech culture data.

## Features

- 🗺️ **Interactive Map** - Full-featured map with zoom, pan, and markers using Leaflet
- 📊 **Layer Management** - Organized layer groups with checkboxes for toggling visibility
- 🎯 **Coordinate Display** - Real-time coordinate and zoom level display
- 🔍 **Advanced Filters** - Filter layers by multiple criteria
- 📱 **Responsive Design** - Works seamlessly on desktop and mobile devices
- 🎨 **Modern UI** - Clean interface with Tailwind CSS

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Mapping**: Leaflet & React-Leaflet
- **UI Components**: Custom React components

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- npm or yarn

### Installation

1. Clone the repository or navigate to the project directory:

```bash
cd /Applications/projects/techculturemaps
```

2. Install dependencies:

```bash
npm install
```

3. Run the development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
techculturemaps/
├── app/                    # Next.js app directory
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Home page
│   └── globals.css        # Global styles
├── components/            # React components
│   ├── Header.tsx         # Top navigation bar
│   ├── Sidebar.tsx        # Layer management panel
│   ├── MapView.tsx        # Map component
│   ├── LayerGroup.tsx     # Layer group component
│   └── CoordinateDisplay.tsx  # Coordinate display
├── public/                # Static assets
├── types/                 # TypeScript type definitions
└── lib/                   # Utility functions
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Features Breakdown

### Map Component
- Interactive map with OpenStreetMap tiles
- Zoom and pan controls
- Custom markers with popups
- Real-time coordinate tracking

### Sidebar
- Collapsible layer panel
- Organized layer groups
- Checkbox controls for layer visibility
- Layer count display

### Header
- Search location input
- Notification and profile icons
- Responsive navigation

## Customization

### Adding New Layers

Edit `components/Sidebar.tsx` and add your layers to the appropriate array:

```typescript
const customLayers = [
  { id: "custom-1", label: "Custom Layer", count: 10 },
  // Add more layers...
];
```

### Changing Map Center

Edit `components/MapView.tsx` and update the initial coordinates:

```typescript
const [coordinates, setCoordinates] = useState({
  lat: YOUR_LATITUDE,
  lng: YOUR_LONGITUDE,
  zoom: ZOOM_LEVEL,
});
```

### Styling

The project uses Tailwind CSS. Customize colors and styles in:
- `tailwind.config.ts` - Tailwind configuration
- `app/globals.css` - Global styles
- Individual component files for component-specific styling

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues and questions, please open an issue in the repository.
