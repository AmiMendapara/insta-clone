import { create } from "zustand";

const getInitialUser = () => {
	try {
		const raw = localStorage.getItem("user-info");
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (!parsed) return null;
		return {
			...parsed,
			followers: Array.isArray(parsed.followers) ? parsed.followers : [],
			following: Array.isArray(parsed.following) ? parsed.following : [],
			posts: Array.isArray(parsed.posts) ? parsed.posts : [],
		};
	} catch {
		return null;
	}
};

const useAuthStore = create((set) => ({
	user: getInitialUser(),
	login: (user) =>
		set({
			user: user
				? {
						...user,
						followers: Array.isArray(user.followers) ? user.followers : [],
						following: Array.isArray(user.following) ? user.following : [],
						posts: Array.isArray(user.posts) ? user.posts : [],
				  }
				: null,
		}),
	logout: () => set({ user: null }),
	setUser: (user) =>
		set({
			user: user
				? {
						...user,
						followers: Array.isArray(user.followers) ? user.followers : [],
						following: Array.isArray(user.following) ? user.following : [],
						posts: Array.isArray(user.posts) ? user.posts : [],
				  }
				: null,
		}),
}));

export default useAuthStore;
