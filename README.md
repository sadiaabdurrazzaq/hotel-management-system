# Hotel Management System

A full-stack Hotel Management System developed to manage hotel operations through a web-based application. The system provides different features for managing users, rooms, bookings, food orders, housekeeping, and payments.

## Live Demo

- **Frontend:** https://hotel-management-system-qrjl.netlify.app/
- **Backend API:** https://sadia.pythonanywhere.com

## Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- HTML5
- CSS3
- React Router

### Backend
- Python
- Django
- Django REST Framework
- SQLite
- JWT Authentication

### Deployment and Tools
- Git and GitHub
- Netlify (Frontend Deployment)
- PythonAnywhere (Backend Deployment)
- PyCharm

## Features

- **User Authentication:** Secure user registration and login using JWT authentication.
- **Role-Based Access:** Different user roles for managing hotel operations.
- **Room Management:** Manage hotel room information and availability.
- **Booking Management:** Handle guest reservations and bookings.
- **Food Orders:** Manage food orders.
- **Housekeeping:** Manage housekeeping operations.
- **Payments:** Handle payment-related operations.
- **Database Management:** Store and manage application data using SQLite.

## Project Structure

```text
hotel-management-system/
│
├── backend/
│   ├── accounts/
│   ├── bookings/
│   ├── food_orders/
│   ├── hotel_project/
│   ├── housekeeping/
│   ├── payments/
│   ├── rooms/
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── ...
│
└── .gitignore
```

## Installation and Setup

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/sadiaabdurrazzaq/hotel-management-system.git
cd hotel-management-system
```

### 2. Backend Setup

Open a terminal and navigate to the backend folder:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

On Windows:

```bash
venv\Scripts\activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend folder and add:

```env
SECRET_KEY=your_django_secret_key
DEBUG=True
```

Run database migrations:

```bash
python manage.py migrate
```

Start the Django development server:

```bash
python manage.py runserver
```

The backend will run at:

```text
http://127.0.0.1:8000/
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the frontend folder and configure the backend API URL:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will run at:

```text
http://localhost:5173/
```

## Environment Variables

The project uses environment variables to configure sensitive and deployment-specific settings.

**Backend (`backend/.env`):**

- `SECRET_KEY`: Django secret key.
- `DEBUG`: Enables or disables Django debug mode.

**Frontend (`frontend/.env`):**

- `VITE_API_BASE_URL`: Base URL of the Django backend API.

Never upload actual secret keys or private environment files to GitHub.

## Deployment

The application is deployed using:

- **Netlify:** Hosts the React frontend.
- **PythonAnywhere:** Hosts the Django REST Framework backend.
- **SQLite:** Stores application data.

The frontend communicates with the backend through API requests.

## Database

The project uses SQLite as its database. The database file is maintained separately and is not included in the GitHub repository.

For a fresh local setup, Django migrations can be used to create the database structure.

## Version Control

Git and GitHub are used for source code management and project collaboration.

**Repository:** https://github.com/sadiaabdurrazzaq/hotel-management-system

## Author

Developed as a Web Development project.
