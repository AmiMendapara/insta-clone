import { useState } from 'react';
import useShowToast from './useShowToast';
import useAuthStore from '../store/authStore';
import usePostStore from '../store/postStore';
import { arrayUnion, doc, getDoc, updateDoc } from 'firebase/firestore';
import { firestore } from '../firebase/firebase';

const usePostComment = () => {
	const [isCommenting, setIsCommenting] = useState(false);
	const showToast = useShowToast();
	const authUser = useAuthStore((state) => state.user);
	const addComment = usePostStore((state) => state.addComment);

	const handlePostComment = async (postId, comment) => {
		if (isCommenting) return;
		if (!authUser) return showToast("Error", "You must be logged in to comment", "error");
		if (!comment.trim()) return;

		setIsCommenting(true);
		const newComment = {
			comment,
			createdAt: Date.now(),
			createdBy: authUser.uid,
			postId,
		};

		try {
			const postRef = doc(firestore, "posts", postId);
			await updateDoc(postRef, {
				comments: arrayUnion(newComment),
			});
			addComment(postId, newComment);

			// પોસ્ટના માલિકને Comment નું Notification મોકલો
			const postSnap = await getDoc(postRef);
			if (postSnap.exists()) {
				const postData = postSnap.data();
				if (postData.createdBy && postData.createdBy !== authUser.uid) {
					const ownerRef = doc(firestore, "users", postData.createdBy);
					await updateDoc(ownerRef, {
						notifications: arrayUnion({
							id: `comment_${postId}_${authUser.uid}_${Date.now()}`,
							type: "comment",
							fromUid: authUser.uid,
							fromUsername: authUser.username,
							fromProfilePic: authUser.profilePicURL || "",
							postId: postId,
							postImage: postData.imageURL || "",
							commentText: comment,
							createdAt: Date.now(),
						}),
					});
				}
			}
		} catch (error) {
			showToast("Error", error.message, "error");
		} finally {
			setIsCommenting(false);
		}
	};

	return { isCommenting, handlePostComment };
};

export default usePostComment;
