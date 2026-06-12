const express = require("express");
const axios = require("axios");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const app = express();

app.use(express.json());


/*
 POST FORM DATA

 Example:
 {
   name:"Rahul",
   phone:"919876543210",
   email:"test@gmail.com",
   message:"Need quotation"
 }

*/

app.post("/send-pdf-whatsapp", async (req,res)=>{

    try {

        const {
            name,
            phone,
            email,
            message
        } = req.body;


        if(!phone){
            return res.status(400).json({
                error:"Phone number required"
            });
        }


        // Create PDF

        const fileName = `customer_${Date.now()}.pdf`;

        const filePath = path.join(
            __dirname,
            "pdf",
            fileName
        );


        if(!fs.existsSync("./pdf")){
            fs.mkdirSync("./pdf");
        }


        const doc = new PDFDocument();

        doc.pipe(
            fs.createWriteStream(filePath)
        );


        doc.fontSize(20)
           .text("Customer Details");


        doc.moveDown();


        doc.fontSize(14)
           .text(`Name: ${name}`)
           .text(`Phone: ${phone}`)
           .text(`Email: ${email}`)
           .text(`Message: ${message}`);


        doc.end();


        // wait pdf creation

        await new Promise(resolve=>{
            setTimeout(resolve,1000)
        });



        // Send PDF to WhatsApp

        const uploadMedia =
        await axios.post(

        `https://graph.facebook.com/v20.0/${process.env.PHONE_NUMBER_ID}/media`,

        {
            messaging_product:"whatsapp",
            type:"document",
            link:
            `https://yourdomain.com/pdf/${fileName}`
        },

        {
            headers:{
                Authorization:
                `Bearer ${process.env.WHATSAPP_TOKEN}`,

                "Content-Type":
                "application/json"
            }
        });



        const mediaId =
        uploadMedia.data.id;



        // Send document message

        await axios.post(

        `https://graph.facebook.com/v20.0/${process.env.PHONE_NUMBER_ID}/messages`,

        {
            messaging_product:"whatsapp",

            to:phone,

            type:"document",

            document:{
                id:mediaId,

                caption:
                `Hello ${name}, here is your requested document.`
            }
        },

        {
            headers:{
                Authorization:
                `Bearer ${process.env.WHATSAPP_TOKEN}`,

                "Content-Type":
                "application/json"
            }
        });



        res.json({

            success:true,

            message:
            "PDF generated and sent on WhatsApp"

        });


    }

    catch(error){

        console.log(
            error.response?.data || error.message
        );


        res.status(500).json({
            error:"Failed"
        });

    }

});



// serve pdf files

app.use(
"/pdf",
express.static(
path.join(__dirname,"pdf")
)
);



app.listen(
process.env.PORT,
()=>{
console.log(
`Server running on ${process.env.PORT}`
);
});