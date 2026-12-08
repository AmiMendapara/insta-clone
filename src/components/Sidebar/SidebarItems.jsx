import React from 'react'
import Home from './Home'
import Notifications from './Notifications'
import CreatePost from './CreatePost'
import ProfileLink from './ProfileLink'
import Search from './Search'
import MessagesLink from './MessagesLink'

const SidebarItems = () => {
  return (
    <>
      <Home/>
      <Search/>
      <MessagesLink/>
      <Notifications/>
      <CreatePost/>
      <ProfileLink/>
    </>
  )
}

export default SidebarItems
