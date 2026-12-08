import { useEffect, useState } from 'react';
import useAuthStore from '../store/authStore';
import useUserProfileStore from '../store/userProfileStore';
import useShowToast from './useShowToast';
import { firestore } from '../firebase/firebase';
import { arrayRemove, arrayUnion, doc, getDoc, updateDoc } from 'firebase/firestore';

const useFollowUser = (userId) => {
    const [isUpdating, setIsUpdating] = useState(false);
    const [isFollowing, setIsFollowing] = useState(false);
    const [isRequested, setIsRequested] = useState(false);
    const authUser = useAuthStore((state) => state.user);
    const setAuthUser = useAuthStore((state) => state.setUser);
    const { userProfile, setUserProfile } = useUserProfileStore();
    const showToast = useShowToast();

    useEffect(() => {
        const checkStatus = async () => {
            if (!authUser || !userId || authUser.uid === userId) return;

            const followingList = Array.isArray(authUser.following) ? authUser.following : [];
            if (followingList.includes(userId)) {
                setIsFollowing(true);
                setIsRequested(false);
                return;
            }

            setIsFollowing(false);
            try {
                const targetRef = doc(firestore, "users", userId);
                const targetSnap = await getDoc(targetRef);
                if (targetSnap.exists()) {
                    const requests = targetSnap.data().followRequests || [];
                    setIsRequested(requests.includes(authUser.uid));
                }
            } catch (error) {
                console.error(error);
            }
        };

        checkStatus();
    }, [authUser, userId]);

    const handleFollowUser = async () => {
        if (!authUser || !userId) return;
        setIsUpdating(true);
        try {
            const currentUserRef = doc(firestore, "users", authUser.uid);
            const targetUserRef = doc(firestore, "users", userId);

            const currentFollowing = Array.isArray(authUser.following) ? authUser.following : [];
            const profileFollowers = Array.isArray(userProfile?.followers) ? userProfile.followers : [];

            if (isFollowing) {
                // Unfollow
                await updateDoc(currentUserRef, { following: arrayRemove(userId) });
                await updateDoc(targetUserRef, { followers: arrayRemove(authUser.uid) });

                const updatedFollowing = currentFollowing.filter((uid) => uid !== userId);
                setAuthUser({ ...authUser, following: updatedFollowing });
                if (userProfile && userProfile.uid === userId) {
                    setUserProfile({
                        ...userProfile,
                        followers: profileFollowers.filter((uid) => uid !== authUser.uid),
                    });
                }
                localStorage.setItem("user-info", JSON.stringify({ ...authUser, following: updatedFollowing }));
                setIsFollowing(false);
            } else if (isRequested) {
                // Cancel Follow Request
                await updateDoc(targetUserRef, { followRequests: arrayRemove(authUser.uid) });
                setIsRequested(false);
                showToast("Info", "Follow request cancelled", "info");
            } else {
                // Send Follow Request
                await updateDoc(targetUserRef, { followRequests: arrayUnion(authUser.uid) });
                setIsRequested(true);
                showToast("Success", "Follow request sent", "success");
            }
        } catch (error) {
            showToast("Error", error.message, "error");
        } finally {
            setIsUpdating(false);
        }
    };

    return { isUpdating, isFollowing, isRequested, handleFollowUser };
};

export default useFollowUser;
