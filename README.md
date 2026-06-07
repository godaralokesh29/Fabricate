# Fabricate

Transform sketches, reference images, and ideas into 3D printable models using AI.

Fabricate is an AI-powered physical compiler that converts rough sketches, images, and natural language descriptions into editable 3D models. Users can draw concepts, upload references, or describe an object in plain English, and Fabricate generates JSCAD code that can be previewed, refined, and exported as STL files for 3D printing.

---

## Overview

Traditional CAD software requires technical expertise and significant time to create even simple models.

Fabricate removes this barrier by allowing users to communicate design intent naturally through:

- Hand-drawn sketches
- Reference images
- Text prompts
- Iterative refinement instructions

The system interprets the input using Gemini, generates procedural JSCAD code, renders a live 3D preview, and enables export for manufacturing through 3D printers.
![alt text](image.png)
![alt text](image-1.png)

---

## Features

### Sketch to 3D

Draw a rough sketch and convert it into a 3D model automatically.

### Image Guided Modeling

Upload one or more reference images and generate corresponding 3D geometry.

### Natural Language Design

Describe an object in plain English.

Example:

```text
Create a cylindrical flower pot with a decorative rim and drainage holes.
```

### AI Generated JSCAD

Fabricate generates valid OpenJSCAD code that can be edited and regenerated.

### Live 3D Preview

Instantly visualize generated models in the browser.

### Iterative Design Workflow

Refine generated models through follow-up prompts.

Example:

```text
Make the handle thicker.
Add rounded edges.
Increase height by 20%.
```

### STL Export

Export final models as STL files ready for slicing and 3D printing.

---

## How It Works

### 1. Input Design

The user can:

- Draw a sketch
- Upload reference images
- Enter a text description

### 2. AI Interpretation

Gemini analyzes the provided inputs and understands the intended geometry.

### 3. Code Generation

The backend generates procedural JSCAD code representing the model.

### 4. Rendering

The frontend renders the generated geometry using JSCAD.

### 5. Refinement

Users can provide additional instructions to modify the design.

### 6. Export

Export the final model as an STL file for manufacturing.

---

## Architecture

```text
+---------------------+
| User Input          |
|                     |
| - Sketch            |
| - Images            |
| - Text Prompt       |
+----------+----------+
           |
           v
+---------------------+
| Gemini API          |
| Design Reasoning    |
+----------+----------+
           |
           v
+---------------------+
| FastAPI Backend     |
| JSCAD Generation    |
+----------+----------+
           |
           v
+---------------------+
| React Frontend      |
| 3D Viewer           |
+----------+----------+
           |
           v
+---------------------+
| STL Export          |
| 3D Printing         |
+---------------------+
```

---

## Tech Stack

### Frontend

- React
- Vite
- TypeScript
- OpenJSCAD
- Three.js (optional for advanced rendering)

### Backend

- FastAPI
- Python
- Gemini API

### AI

- Gemini Multimodal Models
- Prompt Engineering
- JSCAD Code Generation

---

## Project Structure

```text
fabricate/
│
├── backend/
│   ├── app/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── README.md
└── .gitignore
```

---

## Local Development

### Clone Repository

```bash
git clone <repository-url>
cd fabricate
```

---

### Backend Setup

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it:

```bash
# Windows
.venv\Scripts\activate

# Linux / Mac
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file:

```env
GEMINI_API_KEY=your_api_key_here
```

Run the backend:

```bash
uv run uvicorn app.main:app --reload
```

Backend will be available at:

```text
http://localhost:8000
```

---

### Frontend Setup

Install dependencies:

```bash
bun install
```

Start the development server:

```bash
bun run dev
```

Frontend will be available at:

```text
http://localhost:5173
```

---

## Example Workflow

### Step 1

Draw a simple chair sketch.

### Step 2

Provide a prompt:

```text
Generate a modern chair with four legs and a curved backrest.
```

### Step 3

Fabricate generates JSCAD code.

### Step 4

Review the 3D preview.

### Step 5

Refine the model:

```text
Make the seat wider.
Round the corners.
Increase backrest height.
```

### Step 6

Export as STL and print.

---

## Future Improvements

- Multi-part assemblies
- Parametric editing
- Version history
- Collaborative design sessions
- Material-aware generation
- CAD constraint support
- STEP and OBJ export
- AI-powered mesh repair
- Voice-driven design workflow
- Direct slicer integration

---

## Use Cases

- Rapid prototyping
- Product design
- Mechanical concepts
- Educational projects
- Hobbyist 3D printing
- Industrial design ideation
- Architectural mockups

---

## Vision

Fabricate aims to become a true Physical Compiler:

```text
Idea
  ↓
Sketch / Image / Text
  ↓
AI Understanding
  ↓
Procedural Geometry
  ↓
3D Model
  ↓
Manufacturing
```

The long-term goal is to make physical creation as accessible as software development, enabling anyone to transform ideas into manufacturable objects through natural interaction with AI.

---

## License

MIT License

---

Built with ❤️ using React, FastAPI, Gemini, and OpenJSCAD.