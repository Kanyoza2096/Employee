require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files (HTML, CSS, JS)
app.use(express.static('.'));

// Simple in-memory database (no SQLite dependencies)
let employees = [
    {
        id: 1,
        name: 'John Doe',
        number: 'EMP001',
        jobRole: 'Software Engineer',
        monthlySalary: 75000.00,
        grade: 'A',
        createdAt: new Date().toISOString()
    },
    {
        id: 2,
        name: 'Jane Smith',
        number: 'EMP002',
        jobRole: 'Project Manager',
        monthlySalary: 85000.00,
        grade: 'A',
        createdAt: new Date().toISOString()
    },
    {
        id: 3,
        name: 'Mike Johnson',
        number: 'EMP003',
        jobRole: 'HR Specialist',
        monthlySalary: 55000.00,
        grade: 'B',
        createdAt: new Date().toISOString()
    }
];

let nextId = 4;

// Load data from file if exists
function loadData() {
    try {
        if (fs.existsSync('./employees.json')) {
            const data = fs.readFileSync('./employees.json', 'utf8');
            const parsed = JSON.parse(data);
            employees = parsed.employees || employees;
            nextId = parsed.nextId || nextId;
            console.log('✅ Loaded data from file');
        }
    } catch (error) {
        console.log('⚠️  Could not load data file, using default data');
    }
}

// Save data to file
function saveData() {
    try {
        const data = {
            employees: employees,
            nextId: nextId
        };
        fs.writeFileSync('./employees.json', JSON.stringify(data, null, 2));
        console.log('💾 Data saved to file');
    } catch (error) {
        console.error('Error saving data:', error);
    }
}

// Initialize data
loadData();

// API Routes

// Get all employees
app.get('/api/employees', (req, res) => {
    try {
        res.json({ 
            success: true, 
            data: employees,
            count: employees.length 
        });
    } catch (error) {
        console.error('Error fetching employees:', error);
        res.status(500).json({ error: 'Failed to fetch employees' });
    }
});

// Get employee by ID
app.get('/api/employees/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const employee = employees.find(emp => emp.id === id);
        
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }
        
        res.json({ success: true, data: employee });
    } catch (error) {
        console.error('Error fetching employee:', error);
        res.status(500).json({ error: 'Failed to fetch employee' });
    }
});

// Add new employee
app.post('/api/employees', (req, res) => {
    const { name, number, jobRole, monthlySalary, grade } = req.body;
    
    // Validation
    if (!name || !number || !jobRole || !monthlySalary || !grade) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const validGrades = ['A', 'B', 'C', 'D'];
    if (!validGrades.includes(grade)) {
        return res.status(400).json({ error: 'Grade must be A, B, C, or D' });
    }

    // Check if employee number already exists
    const existingEmployee = employees.find(emp => emp.number === number);
    if (existingEmployee) {
        return res.status(400).json({ error: 'Employee number already exists' });
    }

    try {
        const newEmployee = {
            id: nextId++,
            name,
            number,
            jobRole,
            monthlySalary: parseFloat(monthlySalary),
            grade,
            createdAt: new Date().toISOString()
        };

        employees.push(newEmployee);
        saveData();
        
        res.status(201).json({ 
            success: true, 
            message: 'Employee added successfully', 
            data: newEmployee 
        });
    } catch (error) {
        console.error('Error adding employee:', error);
        res.status(500).json({ error: 'Failed to add employee' });
    }
});

// Update employee
app.put('/api/employees/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const { name, number, jobRole, monthlySalary, grade } = req.body;
    
    // Validation
    if (!name || !number || !jobRole || !monthlySalary || !grade) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const validGrades = ['A', 'B', 'C', 'D'];
    if (!validGrades.includes(grade)) {
        return res.status(400).json({ error: 'Grade must be A, B, C, or D' });
    }

    try {
        const employeeIndex = employees.findIndex(emp => emp.id === id);
        
        if (employeeIndex === -1) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        // Check if employee number already exists (excluding current employee)
        const existingEmployee = employees.find(emp => emp.number === number && emp.id !== id);
        if (existingEmployee) {
            return res.status(400).json({ error: 'Employee number already exists' });
        }

        employees[employeeIndex] = {
            ...employees[employeeIndex],
            name,
            number,
            jobRole,
            monthlySalary: parseFloat(monthlySalary),
            grade
        };

        saveData();
        
        res.json({ 
            success: true, 
            message: 'Employee updated successfully',
            data: employees[employeeIndex]
        });
    } catch (error) {
        console.error('Error updating employee:', error);
        res.status(500).json({ error: 'Failed to update employee' });
    }
});

// Delete employee
app.delete('/api/employees/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const employeeIndex = employees.findIndex(emp => emp.id === id);
        
        if (employeeIndex === -1) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const deletedEmployee = employees.splice(employeeIndex, 1)[0];
        saveData();
        
        res.json({ 
            success: true, 
            message: 'Employee deleted successfully',
            data: deletedEmployee
        });
    } catch (error) {
        console.error('Error deleting employee:', error);
        res.status(500).json({ error: 'Failed to delete employee' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        success: true, 
        message: 'Server is running',
        timestamp: new Date().toISOString(),
        employeeCount: employees.length,
        database: 'JSON file storage'
    });
});

// Serve the main HTML file for root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
    res.status(404).json({ 
        success: false, 
        error: 'API endpoint not found',
        path: req.path,
        method: req.method
    });
});

// 404 handler for all other routes - serve HTML for SPA routing
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📱 Employee Management System - Termux`);
    console.log(`💾 Storage: JSON file (employees.json)`);
    console.log(`👥 Sample data: ${employees.length} employees loaded`);
    console.log(`🌐 Frontend: Beautiful UI available at http://localhost:${PORT}`);
    console.log(`⚡ No database setup required!`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down gracefully...');
    saveData();
    console.log('✅ Data saved successfully');
    process.exit(0);
});
