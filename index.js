require("dotenv").config();

const express = require("express");
const UssdMenu = require("ussd-builder");
const mongoose = require("mongoose");

const Model = require("./model/model");

const mongoString = process.env.DATABASE_URL;

mongoose.connect(mongoString, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
});
const database = mongoose.connection;

database.on("error", (error) => {
    console.log(error);
});

database.once("connected", () => {
    console.log("Database connected...");
});

const app = express();

//const routes = require("./routes/routes");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const atCredentials = {
    apiKey: process.env.AT_SANDBOX_APIKEY,
    username: process.env.AT_SANDBOX_USERNAME
};

const AfricasTalking = require("africastalking")(atCredentials);

const sms = AfricasTalking.SMS;

let menu = new UssdMenu();

menu.startState({
    run: () => {
        // use menu.con() to send response without terminating session
        menu.con('Welcome! Ready to register for the Zizi Conference:' +
            '\n1. Get started' +
            '\n2. Get out!');
    },
    // next object links to next state based on user input
    next: {
        '1': 'register',
        '2': 'quit'
    }
});

menu.state('register', {
    run: () => {
        menu.con('Before we go ahead, whats your name?');
    },
    next: {
         '*[a-zA-Z]+': 'register.tickets'
    }
});

menu.state('register.tickets', {
    run: () => {
        // Store name in session instead of global variable
        menu.session.set('name', menu.val);
        menu.con('How many tickets would you like to reserve?');
    },
    next: {
        // using regex to match user input to next state
        '*\\d+': 'end'
    }
});

menu.state('end', {
    run: async () => {
        try {
            // Retrieve data from session
            const name = menu.session.get('name');
            const tickets = parseInt(menu.val, 10);

            // Validate input
            if (!name || isNaN(tickets) || tickets <= 0) {
                menu.end('Invalid input. Please try again.');
                return;
            }

            // Save the data
            const data = new Model({
                name: name,
                tickets: tickets
            });

            await data.save();

            // Send SMS notification
            const options = {
                to: menu.args.phoneNumber,
                message: `Hi ${name}, we've reserved ${tickets} ticket(s) for you.`
            };

            await sms.send(options);

            menu.end('Awesome! We have your tickets reserved. Sending a confirmation text shortly.');
        } catch (error) {
            console.error('Error processing registration:', error);
            menu.end('Sorry, an error occurred. Please try again later.');
        }
    }
});

menu.state('quit', {
    run: () => {
        menu.end("Goodbye :)");
    }
});

// Registering USSD handler with Express

app.post('/ussd', (req, res)=>{
    menu.run(req.body, ussdResult => {
        res.send(ussdResult);
    });
});

// Global error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        message: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        message: 'Route not found'
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});