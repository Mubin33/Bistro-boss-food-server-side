const express = require('express')
const jwt = require('jsonwebtoken'); 
const app = express()
require('dotenv').config()
const cors = require('cors')
const port = process.env.PORT || 5000

app.use(cors())
app.use(express.json()) 





const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const uri = `mongodb+srv://${process.env.USER_NAME}:${process.env.USER_PASS}@cluster0.nqyrr.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();


    const userCollection = client.db('bristo_boss').collection('users')
    const menuCollection = client.db('bristo_boss').collection('menu')
    const reviewCollection = client.db('bristo_boss').collection('reviews')
    const cartCollection = client.db('bristo_boss').collection('carts')




    const verifyToken = (req, res, next)=>{
      console.log(req.headers.authorization)
      const isToken = req.headers.authorization
      if(!isToken){
        return res.status(401).send({massage:"UnAuthorize"})
      } 
      const onlyToken = req.headers.authorization.split(' ')[1] 
      jwt.verify(onlyToken, process.env.JSON_SECRET_KEY, (err, decoded)=>{
        if(err){
          return res.status(401).send({massage:"UnAuthorize"})
        }
        req.decoded=decoded
        next()
      })
    }



    //eita bebohar korar karon holo shamnno kew ba admin na emon kew jate URL e type kore admin er route gulore giye data load korte na pare na pare. tobe sei user kintu admin er route e jete parbe.

    // r jodi admin er route e jawao off kore dite cai. tahole PrivetAdminRoute.jsx fite ta bebohar korte hobe.

    //r ei middelware ta bebohar korar jonno obosshoi verifyToken middeleware ta bebohar korte hobe. ekhane jei oparetion gulo shudu matro user korte parbe jegulor jonno ei middellware ta bebohar korte hobe 
    const verifyAdmin = async(req, res, next)=>{
      const email = req.decoded.email  
      const query = {email:email}
      const user = await userCollection.findOne(query)
      const isAdmin = user?.role === 'admin'
      if(!isAdmin){
        return res.status(403).send({massage:"Forbidden"})
      }
      next()
    }




    // json web token
    app.post('/jwt',  async(req, res)=>{
      const user = req.body
      const token = jwt.sign(user, process.env.JSON_SECRET_KEY, {expiresIn: '5h'})
      
      res.send({token}) 
    })
    
    
    
    
    
    
    // users
    app.get('/users',verifyToken,verifyAdmin,  async(req, res)=>{
      const result = await userCollection.find().toArray()
      res.send(result)
    })
    // ei fetch ta calacche layout er UseAdmin.jsx file theke database theke, ja check kortese current user admin kina
    app.get('/users/:email',verifyToken, async (req, res)=>{
      const email = req.params.email
      const verifyEmail = req.decoded.email
      if(email !== verifyEmail){
        return res.status(403).send({massage:"Forbidden"})
      }

      const query = {email:email}
      const user = await userCollection.findOne(query)
      let admin = false
      if(user){
        admin = user?.role === 'admin'
      }
      res.send({admin})
    })
    // 
    app.post('/users', async(req, res)=>{
      const user = req.body
      // checking user isExist?
      const query = {email: user.email}
      const isExist = await userCollection.findOne(query)
      if(isExist){
        return res.send(isExist)
      }  
      const result = await userCollection.insertOne(user)
      res.send(result)
    })
    app.patch('/users/:id',verifyToken,verifyAdmin, async(req, res)=>{
      const id = req.params.id
      const filter = {_id: new ObjectId(id)}
      const updateDoc = {
        $set:{
          role:'admin'
        }
      }
      const result = await userCollection.updateOne(filter, updateDoc)
      res.send(result)
    })
    app.delete('/users/:id',verifyToken,verifyAdmin, async(req, res)=>{
      const id = req.params.id
      const query = {_id: new ObjectId(id)}
      const result = await userCollection.deleteOne(query)
      res.send(result)
    })




    // menu
    app.get('/menu', async (req, res)=>{
      const result = await menuCollection.find().toArray()
      res.send(result)
    })
    app.get('/menu/:id', async(req, res)=>{
      const id=req.params.id
      const query = {_id: new ObjectId(id)}
      const result = await menuCollection.findOne(query)
      res.send(result)
    })
    app.post('/menu', verifyToken,verifyAdmin, async(req, res)=>{
     const  menu = req.body
     const result = await menuCollection.insertOne(menu)
     res.send(result)
    })
    app.patch('/menu/:id', async(req, res)=>{
      const item = req.body
      const id = req.params.id
      const filter = {_id: new ObjectId(id)}
      const updatedDoc = {
        $set:{
          name: item.name,
          category: item.category,
          price:item.price,
          recipe: item.recipe,
          image: item.image
        }
      }
      const result = await menuCollection.updateOne(filter, updatedDoc)
      res.send(result)
    })
    app.delete('/menu/:id', async(req, res)=>{
      const id = req.params.id
      const query = {_id: new ObjectId(id)}
      const result = await menuCollection.deleteOne(query)
      res.send(result)
    })



 

    // review
    app.get('/reviews',verifyToken,verifyAdmin, async (req, res)=>{
      const result = await reviewCollection.find().toArray()
      res.send(result)
    })






    // cart
    app.get('/carts', async (req, res)=>{
      const email = req.query.email
      const query = {email:email}
      const result = await cartCollection.find(query).toArray()
      res.send(result)
    })

    app.post('/carts', async (req, res)=>{
      const cartItem = req.body
      const result = await cartCollection.insertOne(cartItem)
      res.send(result)
    })

    app.delete('/carts/:id', async(req, res)=>{
      const id = req.params.id
      const query = {_id: new ObjectId(id)}
      const result = await cartCollection.deleteOne(query)
      res.send(result)
    })






    app.get('/admin-stats',verifyToken, verifyAdmin, async(req, res)=>{
      const users= await userCollection.estimatedDocumentCount()
      const menu = await menuCollection.estimatedDocumentCount()


      res.send({
        users,
        menu,
      })
    })


    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);






app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})