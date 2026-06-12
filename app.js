const express = require("express");
const axios = require("axios");
const cors = require("cors");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
require("dotenv").config();


const app = express();


// middleware
app.use(express.json());
app.use(cors());


// create pdf folder
const pdfFolder = path.join(__dirname, "pdf");

if (!fs.existsSync(pdfFolder)) {
    fs.mkdirSync(pdfFolder);
}


// serve pdf files

app.use(
    "/pdf",
    express.static(pdfFolder)
);



// home route

app.get("/", (req, res) => {

    res.send("IncudeX PDF WhatsApp API running");

});




// PDF generator

function createPDF(data) {

    return new Promise((resolve, reject) => {


        try {


            const fileName =
            `lead_${Date.now()}.pdf`;


            const filePath =
            path.join(
                pdfFolder,
                fileName
            );


            const doc =
            new PDFDocument();


            const stream =
            fs.createWriteStream(filePath);


            doc.pipe(stream);



            doc
            .fontSize(22)
            .text("Customer Details");


            doc.moveDown();



            Object.keys(data)
            .forEach(key => {


                doc
                .fontSize(14)
                .text(
                    `${key}: ${data[key]}`
                );


            });



            doc.end();



            stream.on("finish",()=>{


                resolve({

                    fileName,
                    filePath

                });


            });



            stream.on("error",(err)=>{

                reject(err);

            });



        }
        catch(err){

            reject(err);

        }


    });

}






// FORM API


app.post(
"/generate-send-pdf",
async(req,res)=>{


try{


    const formData =
    req.body;


    const {
        name,
        phone
    } = formData;



    if(!phone){

        return res.status(400).json({

            success:false,

            message:"Phone required"

        });

    }




    // create PDF

    const pdf =
    await createPDF(formData);




    // IMPORTANT:
    // use your live domain here
    // localhost will not work for IncudeX server


    const pdfURL =
    `${process.env.DOMAIN_URL}/pdf/${pdf.fileName}`;



    console.log(
        "PDF URL:",
        pdfURL
    );




    // send via IncudeX API


    const response =
    await axios.post(


    `${process.env.INCUDEX_BASE_URL}/v2/whatsapp-business/messages`,


    {

        phone_number_id:
        process.env.PHONE_NUMBER_ID,


        to: phone,


        type:"document",


        document:{

            link: pdfURL,


            filename:
            pdf.fileName,


            caption:
            `Hello ${name || "Customer"}, here is your requested document.`

        }


    },


    {


        headers:{


            Authorization:
            `Bearer ${process.env.INCUDEX_API_KEY}`,


            "Content-Type":
            "application/json"


        }


    });



    res.json({

        success:true,

        message:
        "PDF created and sent successfully",

        file:
        pdf.fileName,

        whatsapp:
        response.data


    });



}
catch(error){


    console.log(
        "ERROR:",
        error.response?.data ||
        error.message
    );


    res.status(500).json({

        success:false,

        message:
        "Something went wrong"

    });


}


});






// global error handler

app.use(
(err,req,res,next)=>{


    console.log(err);


    res.status(500).json({

        error:"Server error"

    });


});






// start server


const PORT =
process.env.PORT || 5000;


app.listen(
PORT,
()=>{

console.log(
`Server running on port ${PORT}`
);

});