import type { TemplateDef } from '../../types'
import { library } from './build'

/** Layouts drawn for one spot: page covers, event pictures, wide posts and video thumbnails. Words stay clear of the parts each app covers or crops. */
export const PLACED: TemplateDef[] = library('social', 'S', 401, [
  // Facebook page covers. Phones crop the sides, so the words sit in the middle.
  ['Facebook cover, skyline', 'A page cover with a street along its foot', 'cover', 'k', '(H([_].34 [t:56:mid]1)1 m1:skyline:18)', ['Life, better placed'], 'facebook'],
  ['Facebook cover, contours', 'A page cover drawn from the land', 'cover', 'b', 'H(m.8:contours [t:48:mid]1.5 m.8:contours)', ['Look at the land first'], 'facebook'],
  ['Facebook cover, photo', 'A page cover with a real place', 'cover', 'c', 'H(p [t:48:mid]1.1 p)', ['Come home to Sky Gardens'], 'facebook', 'front,living'],
  ['Facebook cover, logo repeat', 'A page cover in the logo pattern', 'cover', 'd', 'H(m:logos [t:48:mid]1.4 m:logos)', ['Land into addresses'], 'facebook'],
  ['Facebook cover, homes', 'A page cover with a row of terrace homes', 'cover', 'm', '(H([_].26 [t:48:mid]1)1 m1.3:terraces)', ['Streets worth coming home to'], 'facebook'],
  // LinkedIn company page. The page logo covers the lower left.
  ['Company cover, city', 'A LinkedIn company cover with a city from above', 'cover', 'b', 'H([_].8 [t:32:mid]1.4 m1.4:city)', ['Land into addresses'], 'company'],
  ['Company cover, towers', 'A LinkedIn company cover with apartments', 'cover', 'c', 'H([_].8 [t:32:mid]1.4 m1.4:skyline:14)', ['Life, better placed'], 'company'],
  ['Company cover, timber', 'A LinkedIn company cover on wood grain', 'cover', 'p', 'H([_].8 [t:32:mid]1.4 m1.4:slab)', ['Made to outlast us'], 'company'],
  ['Company cover, land', 'A LinkedIn company cover with contours', 'cover', 'd', 'H([_].8 [t:32:mid]1.4 m1.4:contours)', ['Look at the land first'], 'company'],
  // Facebook events
  ['Event cover, open day', 'Invite people to an open day', 'news', 'c', 'H([t:56:end b.4]1.3 m:door@dark)', ['Come and have a look', '[Date], [time] and [address]'], 'event'],
  ['Event cover, photo', 'An event with a real place', 'news', 'b', 'H([<t:48 b>:mid]1 p1.2:slant-top)', ['An evening at Sky Gardens', '[Date], [time]'], 'event', 'balcony'],
  ['Event cover, information night', 'Invite landowners to talk', 'news', 'k', 'H([t:48:mid b.6]1.3 m:contours)', ['Got a block? Bring your questions', '[Date], [time] and [venue]'], 'event'],
  ['Event cover, countdown', 'Days until a launch', 'news', 'd', 'H([n:mid] [h:40:mid c.4]1.4@lead)', ['[00]', 'Days until the doors open', '[Project name], [date]'], 'event'],
  // Wide posts and thumbnails
  ['Wide post, crane', 'A site update for X, LinkedIn or a video', 'news', 'b', 'H([t:56:mid c.3]1.2 m:crane)', ['Up she goes', 'Site update, [month]'], 'wide'],
  ['Wide post, two photos', 'Two photos and one line', 'photo', 'w', '(H(p p)3 [h:32].8@dark)', ['From the street to the sofa'], 'wide', 'front,living'],
  ['Wide post, big number', 'One number on a wide post', 'figure', 'c', 'H([n:mid]1.5 [s:mid]@dark)', ['112', 'apartments developed at Sky Gardens, Upper Mount Gravatt'], 'wide'],
  ['Thumbnail, question', 'A video thumbnail that asks', 'questions', 'k', 'H([t:72:mid]1.6 m:digger)', ['What is under this block?'], 'wide'],
  ['Thumbnail, photo', 'A video thumbnail with a face or place', 'photo', 'b', 'H(p1.4 [t:56:mid]@lead)', ['Walk through with us'], 'wide', 'living'],
  ['Thumbnail, floors apart', 'A video thumbnail about how a building fits together', 'place', 'm', 'H([t:56:mid]1.2 m:exploded)', ['How a floor comes together'], 'wide'],
  // X
  ['X header, street of lots', 'A profile header with lots along a road', 'cover', 'b', 'H([_].6 [t:40:mid]1.4 m1.3:street)', ['Look for the gap'], 'xheader'],
  ['X header, logo building', 'A profile header with the logo building', 'cover', 'c', 'H([_].6 [t:40:mid]1.4 m1.3:corner)', ['Life, better placed'], 'xheader'],
  // Stories and posts that use the new drawings
  ['Story, crane at work', 'A tall site update', 'news', 'd', '(m2:crane [t:64 b.5])', ['Up she goes', 'Site update, [project], [month]'], 'story'],
  ['Story, timber', 'Wood grain with one line', 'words', 'p', '(m1.6:slab [t:72:mid])', ['Every ring is a good year'], 'story'],
  ['Post, terrace homes', 'A row of homes and one line', 'place', 'k', '([t:64:end]1 m1.2:terraces)', ['Your own front door, on a shared street'], 'post'],
  ['Post, floors apart', 'See how the floors stack', 'place', 'w', 'H([t:48:end]1 m1.4:exploded)', ['Take the lid off'], 'post'],
  ['Post, section', 'A cut through a building', 'place', 'm', '(m2:section [t:48 b.5]1)', ['Cut it in half', 'Living up high, parking down low and light all the way through.'], 'post'],
  ['Post, excavator', 'Say that work has started', 'news', 'c', '(m1.5:digger [t:64:end c.3])', ['First bucket of dirt', '[Address], [date]'], 'post'],
  ['Post, scaffold', 'A progress update', 'timeline', 'b', 'H(m1.2:scaffold [t:48:mid b.6])', ['Level [number], and climbing', '[Project], [month]'], 'post'],
  ['Post, logo pattern', 'The logo as a repeat, with a quiet line', 'words', 'c', '(m1.8:logos [t:56:mid])', ['One idea, many addresses'], 'post'],
  ['Post, masterplan', 'A whole neighbourhood from above', 'place', 'k', '(m2:masterplan [t:48 c.3])', ['Plan the street before the house', 'Drawing, not a survey plan.'], 'post'],
])
