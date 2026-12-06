const firebaseConfig = {
    apiKey: "AIzaSyC7lpzDL9UYtgYSSbrDTsLQ8rHIEV16AWg",
    authDomain: "minimercado-dona-fabiola.firebaseapp.com",
    projectId: "minimercado-dona-fabiola",
    storageBucket: "minimercado-dona-fabiola.firebasestorage.app",
    messagingSenderId: "466182447894",
    appId: "1:466182447894:web:c7c2e836688b65d0b0e637",
    measurementId: "G-5WFCD2CKD4"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

console.log("Firebase conectado correctamente");
