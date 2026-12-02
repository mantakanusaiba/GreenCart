import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axios from "axios";

axios.defaults.withCredentials = true;
axios.defaults.baseURL = import.meta.env.VITE_BACKEND_URL;

export const AppContext = createContext();

export const AppContextProvider = ({children})=>{
    const currency = import.meta.env.VITE_CURRENCY;

    const navigate = useNavigate();
    const [user,setUser] = useState(null)
    const [isSeller,setIsSeller] = useState(false)
    const [showUserLogin,setShowUserLogin] = useState(false)
    const [products,setProducts] = useState([])

    const [cartItems,setCartItems] = useState({})
    const [searchQuery,setSearchQuery] = useState({})

    // check if the seller cookie is still valid
    const fetchSeller = async ()=>{
        try {
            const {data} = await axios.get('/api/seller/is-auth')
            setIsSeller(!!data.success)
        } catch (error) {
            setIsSeller(false)
        }
    }

    // check if the user cookie is still valid (also restores the saved cart)
    const fetchUser = async ()=>{
        try {
            const {data} = await axios.get('/api/user/is-auth')
            if (data.success) {
                setUser(data.user)
                setCartItems(data.user.cartItems || {})
            }
        } catch (error) {
            setUser(null)
        }
    }

    const fetchProducts = async ()=>{
        try {
            const {data} = await axios.get('/api/product/list')
            if (data.success) {
                setProducts(data.products)
            } else {
                toast.error(data.message)
            }
        } catch (error) {
            toast.error(error.response?.data?.message || error.message)
        }
    }

    // save the cart on the server (only for logged-in users)
    const syncCart = async (cartData)=>{
        if (!user) return
        try {
            await axios.post('/api/cart/update', { cartItems: cartData })
        } catch (error) {
            toast.error(error.response?.data?.message || error.message)
        }
    }

    const addToCart=(itemId)=>{
        let cartData= structuredClone(cartItems);
        if(cartData[itemId]){
            cartData[itemId] += 1;
        } else {
            cartData[itemId] = 1;
        }
        setCartItems(cartData);
        syncCart(cartData)
        toast.success("Added to Cart")
    }

    const updateCartItem = (itemId,quantity)=>{
        let cartData = structuredClone(cartItems);
        cartData[itemId] = quantity;
        setCartItems(cartData)
        syncCart(cartData)
        toast.success("Cart Updated")
    }

    const removeFromCart=(itemId)=>{
         let cartData = structuredClone(cartItems);
         if(cartData[itemId]){
            cartData[itemId] -= 1;
            if(cartData[itemId]==0){
                delete cartData[itemId];
            }
         }
         toast.success("Removed from cart")
         setCartItems(cartData);
         syncCart(cartData)
    }

    const getCartCount = ()=>{
        let totalCount=0;
        for (const item in cartItems){
            totalCount += cartItems[item];
        }
        return totalCount;
    }

    const getCartAmount = ()=>{
       let totalAmount = 0;
       for(const items in cartItems){
        let itemInfo = products.find((product)=> product._id === items);
        if (itemInfo && cartItems[items]>0){
            totalAmount += itemInfo.offerPrice * cartItems[items]
        }
       }
       return Math.floor(totalAmount*100)/100;
    }

    useEffect(()=>{
         fetchUser()
         fetchSeller()
         fetchProducts()
    },[])

    const value = {navigate, user, setUser , setIsSeller, isSeller,
        showUserLogin,setShowUserLogin , products, fetchProducts , currency , addToCart
    ,updateCartItem ,removeFromCart , cartItems , setCartItems , searchQuery , setSearchQuery ,
     getCartAmount, getCartCount, axios}
    return <AppContext.Provider value={value}>
        {children}
    </AppContext.Provider>
}

export const useAppContext =()=>{
    return useContext(AppContext)
}
