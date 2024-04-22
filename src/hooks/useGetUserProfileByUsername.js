import { useEffect, useState } from "react";
import { collection, getDocs, query, where, limit } from "firebase/firestore"; // Import the limit function
import { firestore } from "../firebase/firebase";
import useShowToast from "./useShowToast";
import useUserProfileStore from "../store/userProfileStore";

const useGetUserProfileByUsername = (username) => {
    const [isLoading, setIsLoading] = useState(true);
    const showToast = useShowToast();
    const setUserProfile = useUserProfileStore((state) => state.setUserProfile);

    useEffect(() => {
        const getUserProfile = async () => {
            setIsLoading(true);
            try {
                const q = query(collection(firestore, "users"), where("username", "==", username), limit(1)); // Use the limit function
                const querySnapshot = await getDocs(q);
                if (querySnapshot.empty) {
                    setUserProfile(null); // No user profile found
                } else {
                    const userDoc = querySnapshot.docs[0].data();
                    setUserProfile(userDoc);
                    console.log(userDoc);
                }
            } catch (error) {
                showToast('Error', error.message, 'error');
            } finally {
                setIsLoading(false);
            }
        };

        getUserProfile();
    }, [setUserProfile, username, showToast]);

    return { isLoading, userProfile: setUserProfile };
};

export default useGetUserProfileByUsername;


{/*import  { useEffect, useState } from "react";
import useShowToast from "./useShowToast";
import { collection,getDocs,query, where } from "firebase/firestore";
import { firestore } from "../firebase/firebase";
import useUserProfileStore from "../store/userProfileStore";
const useGetUserProfileByUsername = (username) => {
    const [isLoading, setIsLoading] = useState(true);
	const showToast = useShowToast();
    const {userProfile,setUserProfile}=useUserProfileStore();
    useEffect(()=>{
        const getUserProfile=async()=>{
            setIsLoading(true);
            try {
                const q=query(collection(firestore,"users"),where("username","==",username));
                const querySnapshot=await getDocs(q);
                if(querySnapshot.empty) return setUserProfile(null);
                let userDoc;
                querySnapshot.forEach((doc)=>{
                    userDoc=doc.data();
                });
                setUserProfile(userDoc);
                console.log(userDoc);
            } catch (error) {
                showToast('Error',error.message,'error')
            }finally{
                setIsLoading(false);
            }
        }
        getUserProfile()
    },[setUserProfile,username,showToast]);
    return {isLoading,userProfile};
}

export default useGetUserProfileByUsername*/}
